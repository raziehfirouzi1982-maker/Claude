"""NanoEx (by Aktischicht) packaging + product, v2 (detail pass). Real scale, metres.
Run:  python build_nanoex.py <tex_dir> <out_dir>
NanoEx_Package
  OuterPouch  -> OuterPouch_Front [Open_Flap, Peel_Corner], OuterPouch_Back [Open_Flap]
  FoilPouch   -> FoilPouch_Top [Peel_30, Peel_60, Peel_Full], FoilPouch_Bottom
  Product     -> CastingMold [Flex_Outward, Press_Back], NanoEx_Matrix [Lift_Edge, Lift_Corner, Curl, Conform]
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
    b.inputs["Roughness"].default_value = 0.45
    b.inputs["Specular IOR Level"].default_value = 0.3
    b.inputs["Coat Weight"].default_value = 0.45
    b.inputs["Coat Roughness"].default_value = 0.07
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

# ================================================================ v2 geometry helpers
from PIL import Image, ImageFilter

def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)

def ray_R(sdf, dx, dy, rmax=0.3):
    lo = np.zeros_like(dx); hi = np.full_like(dx, rmax)
    for _ in range(44):
        mid = 0.5 * (lo + hi)
        inside = sdf(mid * dx, mid * dy) < 0
        lo = np.where(inside, mid, lo); hi = np.where(inside, hi, mid)
    return lo

def edge_dense(n, k=0.45):
    t = np.linspace(-1, 1, n)
    return (1 - k) * t + k * np.sign(t) * (1 - (1 - np.abs(t)) ** 2)

def map_grid(U, V, hw, hh, sdf):
    """map the square grid (U,V in [-1,1]) onto the region sdf<0 by radial scaling"""
    PX, PY = U * hw, V * hh
    m = np.maximum(np.abs(U), np.abs(V)); m = np.where(m == 0, 1e-9, m)
    BX, BY = PX / m, PY / m
    L = np.hypot(BX, BY); L = np.where(L < 1e-12, 1.0, L)
    R = ray_R(sdf, BX / L, BY / L)
    s = np.where(np.hypot(PX, PY) < 1e-12, 1.0, R / L)
    return PX * s, PY * s

def grid_faces(bm, V, flip=False):
    ny, nx = len(V), len(V[0])
    for j in range(ny - 1):
        for i in range(nx - 1):
            q = (V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i])
            bm.faces.new(q[::-1] if flip else q)

def boundary_ring(n_y, n_x):
    """indices (j,i) of the grid border, CCW"""
    r = [(0, i) for i in range(n_x - 1)] + [(j, n_x - 1) for j in range(n_y - 1)]
    r += [(n_y - 1, i) for i in range(n_x - 1, 0, -1)] + [(j, 0) for j in range(n_y - 1, 0, -1)]
    return r

def sdf_grad(sdf, X, Y, e=1e-5):
    gx = (sdf(X + e, Y) - sdf(X - e, Y)) / (2 * e)
    gy = (sdf(X, Y + e) - sdf(X, Y - e)) / (2 * e)
    L = np.maximum(np.hypot(gx, gy), 1e-9)
    return gx / L, gy / L

def save_normal_from_height(h, path, strength):
    gy, gx = np.gradient(h.astype(np.float32))
    nx, ny, nz = -gx * strength, gy * strength, np.ones_like(h, np.float32)
    l = np.sqrt(nx * nx + ny * ny + nz * nz)
    img = np.stack([nx / l, ny / l, nz / l], -1) * 0.5 + 0.5
    Image.fromarray((img[::-1] * 255).astype(np.uint8)).save(path)

def knurl_crinkle_normal(path, w, h, sdf, seal, px_per_mm=7, crinkle=1.0, seed=1):
    """normal map in planar UV space (bbox w x h): knurled seal band + soft crinkles inside"""
    Wp, Hp = int(w / MM * px_per_mm), int(h / MM * px_per_mm)
    xs = (np.arange(Wp) + 0.5) / Wp * w - w / 2
    ys = (np.arange(Hp) + 0.5) / Hp * h - h / 2
    X, Y = np.meshgrid(xs, ys)
    d = -sdf(X, Y)
    xm, ym = X / MM, Y / MM
    kn = 0.5 + 0.25 * np.sin((xm + ym) * 2 * math.pi / 1.0) + 0.25 * np.sin((xm - ym) * 2 * math.pi / 1.0)
    band = np.clip((seal - 0.5 * MM - d) / (0.4 * MM), 0, 1) * np.clip((d - 0.6 * MM) / (0.3 * MM), 0, 1)
    rng = np.random.default_rng(seed)
    cr = np.zeros_like(X)
    if crinkle > 0:
        for _ in range(140):
            a = rng.uniform(0, math.pi); c = rng.uniform(-0.09, 0.09)
            dist = X * math.cos(a) + Y * math.sin(a) - c
            seg = np.exp(-((-X * math.sin(a) + Y * math.cos(a) - rng.uniform(-0.05, 0.05)) / rng.uniform(0.006, 0.03)) ** 2)
            cr += rng.uniform(0.2, 1.0) * np.exp(-(dist / rng.uniform(0.0004, 0.0018)) ** 2) * seg
        cr = np.asarray(Image.fromarray((np.clip(cr / (cr.max() + 1e-9), 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5)), np.float32) / 255
    hgt = kn * band * 1.0 + cr * crinkle * (d > seal)
    save_normal_from_height(hgt, path, 2.2)

def bbox_uv(ob, x0, x1, y0, y1, flip_u=False):
    me = ob.data
    uv = me.uv_layers.get("UVMap") or me.uv_layers.new(name="UVMap")
    co = get_co(ob)
    li = np.empty(len(me.loops), dtype=np.int32); me.loops.foreach_get("vertex_index", li)
    u = (co[li, 0] - x0) / (x1 - x0); v = (co[li, 1] - y0) / (y1 - y0)
    if flip_u:
        u = 1 - u
    uv.data.foreach_set("uv", np.stack([u, v], 1).ravel())

# ================================================================ pouch panel (any outline)
def pouch_panel(name, sdf, hw, hh, n, seal, bulge, side, parent, mats, thick, seed,
                req=None, creases=0.0, flip_u=False, bbox=None, shared_seed=11, dome_sdf=None, wrinkle=1.0, noise_amp=0.22 * MM, crease_w=0.06):
    U, V = np.meshgrid(edge_dense(n[0]), edge_dense(n[1]))
    X, Y = map_grid(U, V, hw, hh, sdf)
    d = -(dome_sdf or sdf)(X, Y)                     # depth inside outline (tab excluded)
    dmax = min(hw, hh) - seal
    g = np.clip((d - seal) / dmax, 0, 1)
    f = 1 - (1 - g) ** 2.4                           # dome
    # diagonal pinch ridges of a square pillow (towards the corners)
    xn, yn = X / hw, Y / hh
    diag = np.exp(-((np.abs(xn) - np.abs(yn)) / crease_w) ** 2) * np.clip((np.hypot(xn, yn) - 0.35) / 0.6, 0, 1)
    edge_zone = np.exp(-np.maximum(d - seal, 0) / (5 * MM)) * (d > seal)
    base = bulge * f + creases * bulge * diag * (1 - g) * 0.9
    if req is not None:
        rq = req(X, Y); k = 0.6 * MM
        base = np.where(d > seal * 0.98, 0.5 * (base + rq + np.sqrt((base - rq) ** 2 + k * k)) - 0.5 * k * f, 0)
    wr = wrinkle * 0.30 * MM * edge_zone * np.sin(np.arctan2(Y, X) * 52 + seed) * f ** 0.3
    Z = side * (base + wr) + noise_amp * wave_noise(X, Y, shared_seed) + side * thick
    bm = bmesh.new()
    Vt = [[bm.verts.new((X[j, i], Y[j, i], Z[j, i])) for i in range(X.shape[1])] for j in range(X.shape[0])]
    grid_faces(bm, Vt, flip=side < 0)
    ob = obj_from_bm(name, bm, parent)
    for m in mats:
        ob.data.materials.append(m)
    x0, x1, y0, y1 = bbox
    bbox_uv(ob, x0, x1, y0, y1, flip_u)
    solidify(ob, thick, -1.0, 1)
    smooth(ob, 55)
    return ob

# ================================================================ casting mold v2
NE, NC = 36, 16

def rrect(w, h, r, z=0.0):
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

MOLD = dict(rim=104 * MM, rim_r=9 * MM, step_w=1.8 * MM, step_h=0.9 * MM, flange=112 * MM, flange_r=10.5 * MM,
            depth=5.4 * MM, draft=8.0, floor_fillet=1.3 * MM, sheet=0.3 * MM,
            ear=(52.0 * MM, 36 * MM, 5.5 * MM))

def mold_flange_sdf(X, Y):
    M = MOLD
    d = sd_rrect(X, Y, M["flange"] / 2, M["flange"] / 2, M["flange_r"])
    ex, ey, er = M["ear"]
    return smin(d, np.hypot(X - ex, Y - ey) - er, 2.5 * MM)

def casting_mold(parent, mat):
    M = MOLD
    S, R0, D = M["rim"], M["rim_r"], M["depth"]
    wall_h = D - M["step_h"]
    inset = wall_h * math.tan(math.radians(M["draft"]))
    sw, sh = M["step_w"], M["step_h"]
    ctrl = [(sw, 0.0), (sw - 0.15 * MM, -sh), (0.0, -sh), (-inset, -D), (-inset - 4 * MM, -D)]
    pts = np.array(ctrl)
    for _ in range(4):  # Chaikin corner rounding, keep end points
        q = [pts[0]]
        for p0, p1 in zip(pts[:-1], pts[1:]):
            q += [0.78 * p0 + 0.22 * p1, 0.22 * p0 + 0.78 * p1]
        q.append(pts[-1]); pts = np.array(q)
    prof = [tuple(p) for p in pts[1:]]
    for dd in (10, 20, 31, 42):
        prof.append((-inset - dd * MM, -D))
    wx = -inset; ff = 1.2 * MM
    rim_loop_dirs = rrect(S, S, R0)
    # flange outer: radial projection of the rim loop onto the flange outline (with ear)
    P = np.array(rim_loop_dirs)[:, :2]
    L = np.hypot(P[:, 0], P[:, 1])
    Rf = ray_R(mold_flange_sdf, P[:, 0] / L, P[:, 1] / L)
    outer = np.stack([P[:, 0] / L * Rf, P[:, 1] / L * Rf], 1)
    step_out = np.array(rrect(S + 2 * sw, S + 2 * sw, R0 + sw))[:, :2]
    loops = []
    for t in (0.0, 0.25, 0.55, 0.8, 1.0):  # flat flange
        xy = outer + (step_out - outer) * t
        loops.append(np.column_stack([xy, np.zeros(len(xy))]))
    for (dd, z) in prof:
        L2 = np.array(rrect(S + 2 * dd, S + 2 * dd, max(R0 + dd, 1.5 * MM), z))
        loops.append(L2)
    # tiny curl-down lip on the flange edge (stiffening roll)
    lip = np.column_stack([outer * (1 + 0.35 * MM / np.hypot(outer[:, 0], outer[:, 1]))[:, None], np.full(len(outer), -0.35 * MM)])
    loops.insert(0, lip)
    bm = bmesh.new()
    vl = [[bm.verts.new(tuple(p)) for p in L_] for L_ in loops]
    n = len(vl[0])
    for j in range(len(vl) - 1):
        for i in range(n):
            bm.faces.new((vl[j][i], vl[j][(i + 1) % n], vl[j + 1][(i + 1) % n], vl[j + 1][i]))
    # floor: grid patch would be better for deformation -> fill centre with a grid-like poke
    bm.faces.new(vl[-1])
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4], quad_method='BEAUTY', ngon_method='BEAUTY')
    bm.normal_update()
    if sum(f.normal.z * f.calc_area() for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    ob = obj_from_bm("CastingMold", bm, parent)
    ob.data.materials.append(mat)
    bbox_uv(ob, -0.065, 0.065, -0.065, 0.065)
    solidify(ob, M["sheet"], -1.0)
    smooth(ob, 38)
    floor_flat = S / 2 + wx - ff  # half-size of the flat floor
    return ob, floor_flat

# ================================================================ matrix v2 (cast gel slab)
MATRIX = dict(size=99.0 * MM, r=7.6 * MM, t0=1.7 * MM, lip=3.1 * MM, lip_w=3.2 * MM,
              edge_lift=0.55 * MM, lift_w=7 * MM, n=121)

def matrix_slab(parent, mat):
    P = MATRIX
    hs = P["size"] / 2
    sdf = lambda X, Y: sd_rrect(X, Y, hs, hs, P["r"])
    U, V = np.meshgrid(edge_dense(P["n"], 0.6), edge_dense(P["n"], 0.6))
    X, Y = map_grid(U, V, hs, hs, sdf)
    d = np.maximum(-sdf(X, Y), 0)
    # bottom: flat, edges lifted slightly (gel shrinks & curls up at the border)
    lift = P["edge_lift"] * np.clip(1 - d / P["lift_w"], 0, 1) ** 2
    # top: meniscus lip that climbs the mold wall, then the cast plateau
    s = np.clip(1 - d / P["lip_w"], 0, 1)
    top = P["t0"] + (P["lip"] - P["t0"]) * s ** 2.2 + 0.07 * MM * wave_noise(X * 0.7, Y * 0.7, 3) + 0.03 * MM * wave_noise(X * 2.1, Y * 2.1, 8)
    Zb = lift
    Zt = lift + top
    bm = bmesh.new()
    T = [[bm.verts.new((X[j, i], Y[j, i], Zt[j, i])) for i in range(X.shape[1])] for j in range(X.shape[0])]
    B = [[bm.verts.new((X[j, i], Y[j, i], Zb[j, i])) for i in range(X.shape[1])] for j in range(X.shape[0])]
    grid_faces(bm, T)
    grid_faces(bm, B, flip=True)
    # rounded side wall between bottom and top along the border (bead)
    ring = boundary_ring(X.shape[0], X.shape[1])
    gx, gy = sdf_grad(sdf, X, Y)
    rings = []
    for k, (a, h) in enumerate(((0.35, 0.20), (0.55, 0.5), (0.45, 0.80))):
        rr = []
        for (j, i) in ring:
            out = a * MM * math.sin(math.pi * h)
            z = Zb[j, i] + (Zt[j, i] - Zb[j, i]) * h
            rr.append(bm.verts.new((X[j, i] + gx[j, i] * out, Y[j, i] + gy[j, i] * out, z)))
        rings.append(rr)
    seq = [[B[j][i] for (j, i) in ring]] + rings + [[T[j][i] for (j, i) in ring]]
    m = len(ring)
    for a_, b_ in zip(seq[:-1], seq[1:]):
        for i in range(m):
            bm.faces.new((a_[i], a_[(i + 1) % m], b_[(i + 1) % m], b_[i]))
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    ob = obj_from_bm("NanoEx_Matrix", bm, parent)
    ob.data.materials.append(mat)
    bbox_uv(ob, -hs, hs, -hs, hs)
    smooth(ob, 70)
    return ob

# ================================================================ build
def build():
    reset()
    m_front = mat_print("Pouch_Print_Front", "pouch_front_basecolor.png")
    m_back = mat_print("Pouch_Print_Back", "pouch_back_basecolor.png")
    m_pin = mat_simple("Pouch_Inner_Laminate", (0.80, 0.80, 0.81), metal=0.5, rough=0.32)

    # ---- foil outline: square pouch, small rounded corners, peel tab on the +x+y corner
    FW = 130 * MM; fh = FW / 2; FSEAL = 5.5 * MM
    tab_c = np.array([fh - 3.0 * MM, fh - 3.0 * MM])
    def foil_sdf(X, Y):
        d = sd_rrect(X, Y, fh, fh, 2.5 * MM)
        t = np.hypot(X - tab_c[0], Y - tab_c[1]) - 6.0 * MM
        return smin(d, t, 3 * MM)
    ext = fh + 7 * MM
    sq_sdf = lambda X, Y: sd_rrect(X, Y, fh, fh, 2.5 * MM)
    knurl_crinkle_normal(os.path.join(TEX, "foil_normal_v2.png"), 2 * ext, 2 * ext, foil_sdf, FSEAL, crinkle=0.0)
    m_foil_out = mat_simple("Foil_Outer_Satin", (0.50, 0.49, 0.47), metal=1.0, rough=0.24, normal="foil_normal_v2.png", nstr=0.6)
    m_foil_in = mat_simple("Foil_Inner_Bright", (0.93, 0.93, 0.94), metal=1.0, rough=0.10, normal="foil_normal_v2.png", nstr=0.35)
    m_mold = mat_simple("PET_Clear_Mold", (0.975, 0.99, 1.0), rough=0.025, trans=1.0, ior=1.575)
    m_matrix = mat_simple("NanoEx_ECM_Matrix", (1.0, 0.955, 0.82), rough=0.09, trans=1.0, ior=1.36)

    root = empty("NanoEx_Package")
    g_out = empty("OuterPouch", root)
    g_foil = empty("FoilPouch", root)
    g_prod = empty("Product", root)
    T = 0.08 * MM

    # ---- product placement (z of mold flange top)
    M = MOLD
    FLANGE_Z = 2.9 * MM
    floor_z = FLANGE_Z - M["depth"]

    # ---- outer pouch 193 x 150 (measured from photos): 10 mm ribbed end seals, 6 mm side seals,
    #      tear notch on the top edge at the inner edge of the left end seal; product sits at the left end
    OW, OH = 193 * MM, 150 * MM
    FOFF = -20 * MM
    xn = -OW / 2 + 10 * MM
    def o_sdf(X, Y):
        d = sd_rrect(X, Y, OW / 2, OH / 2, 2.0 * MM)
        notch = (OH / 2 - Y) + 2.0 * np.abs(X - xn) - 2.6 * MM
        return np.maximum(d, -notch * 0.45)
    foil_fp = lambda hgt: (lambda X, Y: footprint(X - FOFF, Y, fh - 3 * MM, fh - 3 * MM, 12 * MM, hgt, margin=0.5 * MM, fall=32 * MM))
    bb_o = (-OW / 2, OW / 2, -OH / 2, OH / 2)
    of = pouch_panel("OuterPouch_Front", o_sdf, OW / 2, OH / 2, (170, 132), 6 * MM, 1.0 * MM, +1, g_out, (m_front, m_pin), T, 1,
                     req=foil_fp(4.0 * MM), bbox=bb_o, wrinkle=0.6)
    ob = pouch_panel("OuterPouch_Back", o_sdf, OW / 2, OH / 2, (170, 132), 6 * MM, 0.8 * MM, -1, g_out, (m_back, m_pin), T, 2,
                     req=foil_fp(4.1 * MM), bbox=bb_o, flip_u=True, wrinkle=0.6)
    add_key(of, "Open_Flap", bend_coords(get_co(of), (1, 0), OW / 2 - 26 * MM, 7 * MM, math.radians(115)))
    add_key(ob, "Open_Flap", bend_coords(get_co(ob), (1, 0), OW / 2 - 26 * MM, 7 * MM, math.radians(35), up=-1))
    add_key(of, "Peel_Corner", bend_coords(get_co(of), (OW, OH), math.hypot(OW, OH) / 2 - 45 * MM, 9 * MM, math.radians(150)))
    g_foil.location.x = FOFF; g_prod.location.x = FOFF

    # ---- foil pouch: tight over the tray, puffy dome with diagonal pinch ridges
    top_req = lambda X, Y: footprint(X, Y, M["flange"] / 2, M["flange"] / 2, M["flange_r"], FLANGE_Z + 0.35 * MM, margin=1.6 * MM, fall=3.2 * MM, ear=M["ear"])
    bot_req = lambda X, Y: footprint(X, Y, M["rim"] / 2 - 0.6 * MM, M["rim"] / 2 - 0.6 * MM, M["rim_r"], -(floor_z - M["sheet"]) + 0.6 * MM, margin=2.0 * MM, fall=5 * MM)
    bb_f = (-ext, ext, -ext, ext)
    def foil_pair(sfx, bt, bb, ct, cb):
        t_ = pouch_panel("FoilPouch_Top" + sfx, foil_sdf, fh, fh, (120, 120), FSEAL, bt, +1, g_foil, (m_foil_out, m_foil_in), T, 3,
                         req=top_req, creases=ct, bbox=bb_f, shared_seed=21, dome_sdf=sq_sdf,
                         wrinkle=0.0, noise_amp=0.04 * MM, crease_w=0.16)
        b_ = pouch_panel("FoilPouch_Bottom" + sfx, foil_sdf, fh, fh, (120, 120), FSEAL, bb, -1, g_foil, (m_foil_out, m_foil_in), T, 4,
                         req=bot_req, creases=cb, bbox=bb_f, flip_u=True, shared_seed=21, dome_sdf=sq_sdf,
                         wrinkle=0.0, noise_amp=0.04 * MM, crease_w=0.16)
        return t_, b_
    # basis = packed state (pressed flat inside the outer pouch); "Inflated" = puffy look once taken out (video 02)
    ft, fb = foil_pair("", 0.9 * MM, 0.6 * MM, 0.10, 0.08)
    it, ib = foil_pair("_tmp", 5.2 * MM, 3.6 * MM, 0.22, 0.18)
    add_key(ft, "Inflated", get_co(it)); add_key(fb, "Inflated", get_co(ib))
    for o in (it, ib):
        bpy.data.objects.remove(o, do_unlink=True)
    hd = math.hypot(fh, fh) + 8 * MM
    co = get_co(ft)
    for nm, c0 in (("Peel_30", 0.55 * hd), ("Peel_60", 0.0), ("Peel_Full", -0.95 * hd)):
        add_key(ft, nm, bend_coords(co, (1, 1), c0, 10 * MM, math.radians(165)))

    # ---- product
    mold, floor_half = casting_mold(g_prod, m_mold)
    mold.location.z = FLANGE_Z
    cm = get_co(mold)
    fx = cm.copy(); fx[:, 2] -= 3.2 * (fx[:, 0] ** 2)
    add_key(mold, "Flex_Outward", fx)
    pb = cm.copy(); rr = np.hypot(pb[:, 0], pb[:, 1]); pb[:, 2] += 2.0 * MM * np.exp(-(rr / (24 * MM)) ** 2)
    add_key(mold, "Press_Back", pb)

    mx = matrix_slab(g_prod, m_matrix)
    mx.location.z = floor_z + 0.02 * MM
    c = get_co(mx)
    add_key(mx, "Lift_Edge", bend_coords(c, (-1, 0), 22 * MM, 26 * MM, math.radians(62)))
    add_key(mx, "Lift_Corner", bend_coords(c, (1, 1), 40 * MM, 16 * MM, math.radians(75)))
    add_key(mx, "Curl", bend_coords(c, (1, 0), -50 * MM, 30 * MM, 3.3))
    cv = c.copy(); r = np.hypot(cv[:, 0], cv[:, 1]); cv[:, 2] -= 7 * MM * np.clip(1 - (r / (72 * MM)) ** 2, 0, 1)
    add_key(mx, "Conform", cv)
    print("matrix gap to floor-flat edge (mm):", round((floor_half - MATRIX["size"] / 2) * 1000, 2))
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
    bpy.context.view_layer.update()
    from mathutils.kdtree import KDTree
    def kd(o):
        c = get_co(o) + np.array(o.matrix_world.translation)
        t = KDTree(len(c))
        for i, v in enumerate(c): t.insert((v[0], v[1], 0), i)
        t.balance(); return t, c
    def check(inner, outer, up):
        t, oc = kd(outer); ic = get_co(inner) + np.array(inner.matrix_world.translation)
        worst = 1e9
        for v in ic[::2]:
            for (_, i, _) in t.find_n((v[0], v[1], 0), 3):
                worst = min(worst, (oc[i][2] - v[2]) * up)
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
