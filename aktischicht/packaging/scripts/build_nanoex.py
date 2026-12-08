"""Build NanoEx (by Aktischicht) packaging + product in real scale (metres), export GLB.
Run:  python build_nanoex.py <tex_dir> <out_dir>
Hierarchy:
  NanoEx_Package
    OuterPouch            -> OuterPouch_Front (shape key Open_Flap), OuterPouch_Back
    FoilPouch             -> FoilPouch_Top (Peel_30 / Peel_60 / Peel_Full), FoilPouch_Bottom
    Product               -> CastingMold (Flex_Outward / Press_Back), NanoEx_Matrix (Lift_Edge / Lift_Corner / Curl / Conform)
"""
import sys, math, os
import bpy, bmesh
import numpy as np
from mathutils import Vector

TEX = sys.argv[-2]
OUT = sys.argv[-1]
os.makedirs(OUT, exist_ok=True)
MM = 0.001

# ---------------------------------------------------------------- utilities
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.unit_settings.system = 'METRIC'
    s.unit_settings.scale_length = 1.0

def empty(name, parent=None, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    e.empty_display_type = 'PLAIN_AXES'
    e.empty_display_size = 0.02
    e.location = loc
    bpy.context.scene.collection.objects.link(e)
    if parent:
        e.parent = parent
    return e

def obj_from_bm(name, bm, parent=None, loc=(0, 0, 0)):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    bpy.context.scene.collection.objects.link(ob)
    if parent:
        ob.parent = parent
    return ob

def apply_mods(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev)
    old = ob.data
    ob.modifiers.clear()
    ob.data = me
    me.name = old.name
    bpy.data.meshes.remove(old)

def solidify(ob, t, offset=-1.0, mat_offset=0, rim=True):
    m = ob.modifiers.new("Solidify", 'SOLIDIFY')
    m.thickness = t
    m.offset = offset
    m.use_even_offset = True
    m.use_rim = rim
    m.material_offset = mat_offset
    m.material_offset_rim = mat_offset
    apply_mods(ob)

def smooth(ob, angle=35):
    me = ob.data
    me.shade_smooth()
    # mark sharp edges above angle so glTF splits normals there
    bm = bmesh.new(); bm.from_mesh(me)
    sharp = []
    for e in bm.edges:
        if len(e.link_faces) == 2:
            a = e.link_faces[0].normal.angle(e.link_faces[1].normal, 0)
            sharp.append(a > math.radians(angle))
        else:
            sharp.append(False)
    bm.free()
    attr = me.attributes.get("sharp_edge") or me.attributes.new("sharp_edge", 'BOOLEAN', 'EDGE')
    attr.data.foreach_set("value", sharp)

def planar_uv(ob, w, h, flip_u=False):
    me = ob.data
    uv = me.uv_layers.get("UVMap") or me.uv_layers.new(name="UVMap")
    co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    li = np.empty(len(me.loops), dtype=np.int32); me.loops.foreach_get("vertex_index", li)
    u = co[li, 0] / w + 0.5
    v = co[li, 1] / h + 0.5
    if flip_u:
        u = 1.0 - u
    uv.data.foreach_set("uv", np.stack([u, v], 1).ravel())

def bend_coords(co, direction, c0, R, tmax, up=1.0):
    """roll the part of a sheet with s = dot(xy,dir) - c0 > 0 up (around an axis R above it)."""
    d = np.array(direction, float); d /= np.linalg.norm(d)
    perp = np.array([-d[1], d[0]])
    xy = co[:, :2]
    s = xy @ d - c0
    t = xy @ perp
    z = co[:, 2] * up
    out = co.copy()
    m = s > 0
    th = np.minimum(s / R, tmax)
    extra = np.maximum(s - R * tmax, 0)
    rr = R - z
    s2 = rr * np.sin(th) + extra * np.cos(tmax)
    z2 = R - rr * np.cos(th) + extra * np.sin(tmax)
    s2 = np.where(m, s2, s); z2 = np.where(m, z2, z)
    nxy = (s2 + c0)[:, None] * d[None, :] + t[:, None] * perp[None, :]
    out[:, :2] = nxy
    out[:, 2] = z2 * up
    return out

def get_co(ob):
    me = ob.data
    co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", co)
    return co.reshape(-1, 3)

def add_key(ob, name, co):
    if not ob.data.shape_keys:
        ob.shape_key_add(name="Basis", from_mix=False)
    k = ob.shape_key_add(name=name, from_mix=False)
    k.data.foreach_set("co", co.ravel())
    k.value = 0.0
    return k

# ---------------------------------------------------------------- materials
def principled(name):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    nt = m.node_tree
    return m, nt, nt.nodes["Principled BSDF"]

def img_node(nt, path, non_color=False):
    n = nt.nodes.new("ShaderNodeTexImage")
    n.image = bpy.data.images.load(path)
    if non_color:
        n.image.colorspace_settings.name = "Non-Color"
    return n

def normal_map(nt, bsdf, path, strength=1.0):
    t = img_node(nt, path, True)
    nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = strength
    nt.links.new(t.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])

def mat_print(name, tex):
    m, nt, b = principled(name)
    t = img_node(nt, os.path.join(TEX, tex))
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.42
    b.inputs["Coat Weight"].default_value = 0.0
    b.inputs["Coat Roughness"].default_value = 0.12
    normal_map(nt, b, os.path.join(TEX, "pouch_seal_normal.png"), 0.6)
    return m

def mat_simple(name, col, metal=0.0, rough=0.4, trans=0.0, ior=1.45, alpha=1.0, normal=None, nstr=1.0):
    m, nt, b = principled(name)
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    b.inputs["Transmission Weight"].default_value = trans
    b.inputs["IOR"].default_value = ior
    if normal:
        normal_map(nt, b, os.path.join(TEX, normal), nstr)
    m.use_backface_culling = False
    return m

# ---------------------------------------------------------------- pouch panels
def wave_noise(x, y, seed):
    rng = np.random.default_rng(seed)
    z = np.zeros_like(x)
    for _ in range(6):
        kx, ky = rng.uniform(-90, 90, 2)
        ph = rng.uniform(0, 6.28)
        z += np.sin(kx * x + ky * y + ph)
    return z / 6.0

def sd_rrect(X, Y, hw, hh, r):
    qx = np.abs(X) - (hw - r); qy = np.abs(Y) - (hh - r)
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r

def footprint(X, Y, hw, hh, r, height, margin=2.8 * MM, fall=3.0 * MM, ear=None):
    d = sd_rrect(X, Y, hw, hh, r)
    if ear is not None:
        ex, ey, er = ear
        d = np.minimum(d, np.hypot(X - ex, Y - ey) - er)
    s = np.clip((d - margin) / fall, 0, 1)
    return height * (1 - s * s * (3 - 2 * s))

def pillow_panel(name, w, h, seal, bulge, side, res, seed, parent, mat_out, mat_in, thick, flip_u=False, req=None):
    nx, ny = int(w / res) + 1, int(h / res) + 1
    xs = np.linspace(-w / 2, w / 2, nx); ys = np.linspace(-h / 2, h / 2, ny)
    X, Y = np.meshgrid(xs, ys)
    # pillow profile inside the seal border
    iw, ih = w / 2 - seal, h / 2 - seal
    u = np.clip(np.abs(X) / iw, 0, 1); v = np.clip(np.abs(Y) / ih, 0, 1)
    f = np.clip((1 - u ** 3.2) * (1 - v ** 3.2), 0, 1) ** 0.55
    # soft pinch wrinkles where the pillow meets the seal
    edge = np.minimum(iw - np.abs(X), ih - np.abs(Y))
    wr = np.exp(-np.maximum(edge, 0) / (6 * MM)) * (np.abs(X) < iw) * (np.abs(Y) < ih)
    wrk = 0.35 * MM * wr * np.sin(np.arctan2(Y, X) * 46 + seed)
    base = bulge * f
    if req is not None:
        rq = req(X, Y); k = 0.5 * MM
        base = 0.5 * (base + rq + np.sqrt((base - rq) ** 2 + k * k)) - 0.5 * k * f  # smooth max
        base = np.where(f > 0, base, 0)
    Z = side * (base + wrk * f) + 0.25 * MM * wave_noise(X, Y, 11)  # shared waviness (same seed for both panels)
    Z += side * thick  # panels meet at z=0 on their inner faces
    bm = bmesh.new()
    verts = [[bm.verts.new((X[j, i], Y[j, i], Z[j, i])) for i in range(nx)] for j in range(ny)]
    for j in range(ny - 1):
        for i in range(nx - 1):
            q = (verts[j][i], verts[j][i + 1], verts[j + 1][i + 1], verts[j + 1][i])
            bm.faces.new(q if side > 0 else q[::-1])
    ob = obj_from_bm(name, bm, parent)
    ob.data.materials.append(mat_out); ob.data.materials.append(mat_in)
    planar_uv(ob, w, h, flip_u)
    solidify(ob, thick, -1.0, 1)
    smooth(ob, 50)
    return ob

# ---------------------------------------------------------------- casting mold
NE, NC = 30, 14

def rrect(w, h, r, z=0.0):
    """rounded rect loop with fixed vertex correspondence; starts at +x edge, CCW"""
    pts = []
    hw, hh = w / 2, h / 2
    r = max(r, 0.3 * MM)
    corners = [(hw - r, hh - r, 0), (-hw + r, hh - r, 90), (-hw + r, -hh + r, 180), (hw - r, -hh + r, 270)]
    starts = [(hw, -hh + r), (hw - r, hh), (-hw, hh - r), (-hw + r, -hh)]
    ends = [(hw, hh - r), (-hw + r, hh), (-hw, -hh + r), (hw - r, -hh)]
    for k in range(4):
        (sx, sy), (ex, ey) = starts[k], ends[k]
        for i in range(NE):
            t = i / NE
            pts.append((sx + (ex - sx) * t, sy + (ey - sy) * t, z))
        cx, cy, a0 = corners[k]
        for i in range(NC):
            a = math.radians(a0 + 90 * i / NC)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a), z))
    return pts

def casting_mold(parent, mat):
    RIM = 106 * MM; R0 = 6 * MM; DEPTH = 4.0 * MM
    prof = []  # (offset d, z) from flange edge down to floor
    # flange (outer -> rim)
    for t in np.linspace(0, 1, 5):
        prof.append(("flange", t))
    # rim fillet: centre (d=1.1, z=-1.1) mm, r=1.1, 90->180 deg
    for a in np.linspace(90, 180, 7)[1:]:
        ar = math.radians(a)
        prof.append(("d", (1.1 + 1.1 * math.cos(ar)) * MM, (-1.1 + 1.1 * math.sin(ar)) * MM))
    # draft wall down to (d=-1.3, z=-3.2)
    prof.append(("d", -0.65 * MM, -2.15 * MM))
    # floor fillet: centre (d=-2.1, z=-3.2), r=0.8, 0 -> -90 deg
    for a in np.linspace(0, -90, 6):
        ar = math.radians(a)
        prof.append(("d", (-2.1 + 0.8 * math.cos(ar)) * MM, (-3.2 + 0.8 * math.sin(ar)) * MM))
    for d in (-4, -9, -18, -30):
        prof.append(("d", d * MM, -DEPTH))
    FL_W, FL_H = 116 * MM, 112 * MM
    outer = rrect(FL_W, FL_H, 7 * MM)
    # ear/tab at the +x,+y corner (used to grip the mold)
    out = []
    for (x, y, z) in outer:
        ang = math.atan2(y, x)
        dd = (ang - math.radians(44)); dd = (dd + math.pi) % (2 * math.pi) - math.pi
        push = 5.0 * MM * math.exp(-(dd / 0.16) ** 2)
        out.append((x + push * math.cos(ang), y + push * math.sin(ang), z))
    rim = rrect(RIM + 2.2 * MM, RIM + 2.2 * MM, R0 + 1.1 * MM)
    loops = []
    for kind, a, *rest in prof:
        if kind == "flange":
            t = a
            loops.append([(o[0] + (r[0] - o[0]) * t, o[1] + (r[1] - o[1]) * t, 0.0) for o, r in zip(out, rim)])
        else:
            d, z = a, rest[0]
            loops.append(rrect(RIM + 2 * d, RIM + 2 * d, R0 + d, z))
    bm = bmesh.new()
    vl = [[bm.verts.new(p) for p in L] for L in loops]
    n = len(vl[0])
    for j in range(len(vl) - 1):
        for i in range(n):
            bm.faces.new((vl[j][i], vl[j][(i + 1) % n], vl[j + 1][(i + 1) % n], vl[j + 1][i]))
    bm.faces.new(vl[-1])
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4], quad_method='BEAUTY', ngon_method='BEAUTY')
    bm.normal_update()
    if sum(f.normal.z for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    ob = obj_from_bm("CastingMold", bm, parent)
    ob.data.materials.append(mat)
    planar_uv(ob, FL_W, FL_H)
    solidify(ob, 0.35 * MM, -1.0)
    smooth(ob, 40)
    return ob, -DEPTH

# ---------------------------------------------------------------- matrix sheet
def matrix_sheet(parent, mat, size=100 * MM, thick=1.0 * MM, res=1.25 * MM):
    n = int(size / res) + 1
    xs = np.linspace(-size / 2, size / 2, n)
    X, Y = np.meshgrid(xs, xs)
    # round the corners (r=4mm) by pulling corner verts onto the arc
    r = 4 * MM; c = size / 2 - r
    ax, ay = np.abs(X), np.abs(Y)
    m = (ax > c) & (ay > c)
    dx, dy = ax - c, ay - c
    L = np.maximum(np.hypot(dx, dy), 1e-9)
    s = np.minimum(1.0, r / L)
    X = np.where(m, np.sign(X) * (c + dx * s), X)
    Y = np.where(m, np.sign(Y) * (c + dy * s), Y)
    rng = np.random.default_rng(5)
    Z = 0.06 * MM * wave_noise(X * 0.6, Y * 0.6, 3)  # gel surface irregularity
    bm = bmesh.new()
    V = [[bm.verts.new((X[j, i], Y[j, i], Z[j, i] + thick)) for i in range(n)] for j in range(n)]
    for j in range(n - 1):
        for i in range(n - 1):
            bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
    ob = obj_from_bm("NanoEx_Matrix", bm, parent)
    ob.data.materials.append(mat)
    planar_uv(ob, size, size)
    solidify(ob, thick, -1.0)
    smooth(ob, 60)
    return ob

# ---------------------------------------------------------------- build
def build():
    reset()
    m_front = mat_print("Pouch_Print_Front", "pouch_front_basecolor.png")
    m_back = mat_print("Pouch_Print_Back", "pouch_back_basecolor.png")
    m_pin = mat_simple("Pouch_Inner_Laminate", (0.80, 0.80, 0.81), metal=0.55, rough=0.35)
    m_foil = mat_simple("Aluminium_Foil", (0.90, 0.90, 0.91), metal=1.0, rough=0.26, normal="foil_crinkle_normal.png", nstr=0.18)
    m_mold = mat_simple("PET_Clear_Mold", (0.97, 0.985, 1.0), rough=0.03, trans=1.0, ior=1.57)
    m_matrix = mat_simple("NanoEx_ECM_Matrix", (0.98, 0.93, 0.72), rough=0.07, trans=1.0, ior=1.36)

    root = empty("NanoEx_Package")
    g_out = empty("OuterPouch", root)
    g_foil = empty("FoilPouch", root)
    g_prod = empty("Product", root)

    T = 0.08 * MM
    OW, OH, FW, FH = 188 * MM, 146 * MM, 150 * MM, 130 * MM
    foil_fp = lambda hgt: (lambda X, Y: footprint(X, Y, FW / 2 - 6 * MM, FH / 2 - 6 * MM, 4 * MM, hgt))
    of = pillow_panel("OuterPouch_Front", OW, OH, 7 * MM, 3.8 * MM, +1, 1.5 * MM, 1, g_out, m_front, m_pin, T, req=foil_fp(3.5 * MM))
    ob = pillow_panel("OuterPouch_Back", OW, OH, 7 * MM, 3.0 * MM, -1, 1.5 * MM, 2, g_out, m_back, m_pin, T, flip_u=True, req=foil_fp(3.5 * MM))
    # outer pouch opens on its right short edge (as in video 01/02)
    add_key(of, "Open_Flap", bend_coords(get_co(of), (1, 0), OW / 2 - 26 * MM, 7 * MM, math.radians(115)))
    add_key(ob, "Open_Flap", bend_coords(get_co(ob), (1, 0), OW / 2 - 26 * MM, 7 * MM, math.radians(35), up=-1))

    ear = (59.5 * MM, 57.4 * MM, 4.5 * MM)
    top_req = lambda X, Y: footprint(X, Y, 58 * MM, 56 * MM, 7 * MM, 2.45 * MM, ear=ear)
    bot_req = lambda X, Y: footprint(X, Y, 54.1 * MM, 54.1 * MM, 7.1 * MM, 2.95 * MM)
    ft = pillow_panel("FoilPouch_Top", FW, FH, 6 * MM, 2.0 * MM, +1, 1.5 * MM, 3, g_foil, m_foil, m_foil, T, req=top_req)
    fb = pillow_panel("FoilPouch_Bottom", FW, FH, 6 * MM, 1.6 * MM, -1, 1.5 * MM, 4, g_foil, m_foil, m_foil, T, req=bot_req)
    hd = math.hypot(75, 65) * MM
    co = get_co(ft)
    for nm, c0 in (("Peel_30", 0.55 * hd), ("Peel_60", 0.0), ("Peel_Full", -0.92 * hd)):
        add_key(ft, nm, bend_coords(co, (75, 65), c0, 9 * MM, math.radians(168)))

    mold, floor = casting_mold(g_prod, m_mold)
    mold.location.z = 1.9 * MM  # flange sits just under the top foil
    cm = get_co(mold)
    fx = cm.copy(); fx[:, 2] -= 3.6 * (fx[:, 0] ** 2)  # bend mold sides outward (narration step 5)
    add_key(mold, "Flex_Outward", fx)
    pb = cm.copy(); rr = np.hypot(pb[:, 0], pb[:, 1]); pb[:, 2] += 1.8 * MM * np.exp(-(rr / (22 * MM)) ** 2)
    add_key(mold, "Press_Back", pb)  # press backside lightly (step 3/4)

    mx = matrix_sheet(g_prod, m_matrix)
    mx.location.z = mold.location.z + floor + 0.03 * MM
    c = get_co(mx)
    add_key(mx, "Lift_Edge", bend_coords(c, (-1, 0), 22 * MM, 26 * MM, math.radians(62)))
    add_key(mx, "Lift_Corner", bend_coords(c, (1, 1), 40 * MM, 16 * MM, math.radians(75)))
    add_key(mx, "Curl", bend_coords(c, (1, 0), -50 * MM, 30 * MM, 3.3))
    cv = c.copy(); r = np.hypot(cv[:, 0], cv[:, 1]); cv[:, 2] -= 7 * MM * np.clip(1 - (r / (72 * MM)) ** 2, 0, 1)
    add_key(mx, "Conform", cv)  # drape into a concave wound bed
    return root

def select_tree(root):
    bpy.ops.object.select_all(action='DESELECT')
    def rec(o):
        o.select_set(True)
        for ch in o.children:
            rec(ch)
    rec(root)
    bpy.context.view_layer.objects.active = root

def export(root, path):
    select_tree(root)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True,
                              export_morph=True, export_apply=False, export_yup=True,
                              export_extras=False, export_image_format='AUTO')

def clearance():
    from mathutils.kdtree import KDTree
    def kd(o):
        c = get_co(o) + np.array(o.matrix_world.translation)
        t = KDTree(len(c))
        for i, v in enumerate(c): t.insert((v[0], v[1], 0), i)
        t.balance(); return t, c
    def check(inner, outer, up):
        t, oc = kd(outer); ic = get_co(inner) + np.array(inner.matrix_world.translation)
        worst = 1e9
        for v in ic[::3]:
            _, i, _ = t.find((v[0], v[1], 0))
            gap = (oc[i][2] - v[2]) * up
            worst = min(worst, gap)
        print("clearance", inner.name, "->", outer.name, round(worst * 1000, 2), "mm")
    O = bpy.data.objects
    check(O["CastingMold"], O["FoilPouch_Top"], 1); check(O["CastingMold"], O["FoilPouch_Bottom"], -1)
    check(O["NanoEx_Matrix"], O["FoilPouch_Top"], 1)
    check(O["FoilPouch_Top"], O["OuterPouch_Front"], 1); check(O["FoilPouch_Bottom"], O["OuterPouch_Back"], -1)

if __name__ == "__main__":
    root = build()
    clearance()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "nanoex_packaging.blend"))
    export(root, os.path.join(OUT, "nanoex_packaging_full.glb"))
    for nm, fn in (("OuterPouch", "outer_pouch.glb"), ("FoilPouch", "foil_pouch.glb"), ("Product", "mold_and_matrix.glb")):
        export(bpy.data.objects[nm], os.path.join(OUT, fn))
    for o in bpy.data.objects:
        if o.type == 'MESH':
            print(o.name, len(o.data.vertices), [k.name for k in (o.data.shape_keys.key_blocks if o.data.shape_keys else [])],
                  tuple(round(v * 1000, 1) for v in o.dimensions))
