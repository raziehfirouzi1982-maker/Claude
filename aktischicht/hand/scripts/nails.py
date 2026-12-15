# Build separate nail-plate meshes (crisp edges, free edge) fitted to the skin of the R hand
import bpy, bmesh, numpy as np, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
bpy.ops.wm.open_mainfile(filepath="/home/claude/work/hand/hand_A.blend")
ob = bpy.data.objects['Hand_R']; arm = bpy.data.objects['HandRig_R']; me = ob.data
B = arm.data.bones
bm = bmesh.new(); bm.from_mesh(me); bvh = BVHTree.FromBMesh(bm)
co = np.array([v.co[:] for v in me.vertices]); nor = np.array([v.normal[:] for v in me.vertices])
nail = np.zeros(len(co)); me.attributes['nail'].data.foreach_get('value', nail)
def sstep(a, b, x):
    t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
verts = []; faces = []; svals = []; rvals = []
for f in range(1, 6):
    bn = B[f'finger{f}-3.R']; h = np.array(bn.head_local); t = np.array(bn.tail_local); L = np.linalg.norm(t - h); ax = (t - h) / L
    # nail verts belonging to this finger: near distal bone
    rel = co - h; u = rel @ ax
    perp = np.linalg.norm(rel - np.outer(u, ax), axis=1)
    sel = (nail > 0.55) & (u > -0.004) & (u < L + 0.01) & (perp < 0.014)
    d = nor[sel].mean(0); d -= ax * (d @ ax); d /= np.linalg.norm(d); lat = np.cross(ax, d)
    us = rel[sel] @ ax; vs = rel[sel] @ lat
    u0, u1 = np.percentile(us, 1), np.percentile(us, 99.5); hw = np.percentile(np.abs(vs), 97) * 1.04
    # end plate where the dorsal surface starts to roll over the tip
    for uu in np.linspace(u0 + (u1 - u0) * 0.5, u1, 40):
        hit, n, _, _ = bvh.ray_cast(Vector(h + ax * uu + lat * np.median(vs) + d * 0.03), Vector(-d))
        if hit is None or np.dot(np.array(n), d) < 0.55: u1 = uu; break
    vc = np.median(vs)
    if f == 1: hw *= 1.02
    print(f, 'nail len mm', round((u1 - u0) * 1000, 1), 'width mm', round(hw * 2000, 1))
    NR, NC = 30, 22
    base = len(verts)
    grid_top = np.zeros((NR + 4, NC, 3)); grid_bot = np.zeros((NR + 4, NC, 3))
    for i in range(NR):
        s = i / (NR - 1)
        for j in range(NC):
            r = -1 + 2 * j / (NC - 1)
            us_ = u0 + (u1 - u0) * 0.20 * (r * r) ** 1.3   # convex proximal edge
            ue_ = u1 - (u1 - u0) * 0.07 * (r * r) ** 1.5    # gently rounded distal edge
            uu = us_ + s * (ue_ - us_)
            # slight taper toward proximal
            w = hw * (0.93 + 0.07 * sstep(0, 0.4, s)) * (1 - 0.10 * sstep(0.75, 1.0, s))
            rr = abs(r)
            if s > 0.8: vv_shrink = 1

            vv = vc + r * w
            p0 = h + ax * uu + lat * vv + d * 0.03
            hit, n, idx, dist = bvh.ray_cast(Vector(p0), Vector(-d))
            if hit is None:
                hit = Vector(p0 - d * 0.03); n = Vector(d)
            hit, n, _, _ = bvh.find_nearest(hit)
            hit = np.array(hit); n = np.array(n)
            e = min(1.0, s / 0.10, (1 - abs(r)) / 0.16)
            e = e * e * (3 - 2 * e)
            grid_top[i, j] = hit + n * (-0.00008 + 0.00034 * e)
            grid_bot[i, j] = hit - n * 0.00030
    # free edge rows extend beyond the tip (short, follows curvature, narrows)
    tangent = grid_top[NR - 1] - grid_top[NR - 3]; tangent /= np.linalg.norm(tangent, axis=1, keepdims=True)
    tangent = tangent * 0.4 + ax[None] * 0.6; tangent /= np.linalg.norm(tangent, axis=1, keepdims=True)
    mid = grid_top[NR - 1].mean(0)
    for k in range(4):
        ext = 0.00028 * (k + 1)
        nar = 1 - 0.035 * (k + 1) ** 1.5
        top = grid_top[NR - 1] + tangent * ext - d * ext * 0.15
        top = mid + (top - mid) * np.array([nar] * 3) if False else top
        cen = top.mean(0); top = cen + (top - cen) * nar
        grid_top[NR + k] = top
        grid_bot[NR + k] = top - d * 0.00034
    RR = NR + 4
    for g in (grid_top, grid_bot):
        for i in range(RR):
            for j in range(NC):
                verts.append(g[i, j]); svals.append(min(1.2, i / (NR - 1))); rvals.append(-1 + 2 * j / (NC - 1))
    T = base; Bo = base + RR * NC
    idx = lambda o, i, j: o + i * NC + j
    for i in range(RR - 1):
        for j in range(NC - 1):
            faces.append([idx(T, i, j), idx(T, i + 1, j), idx(T, i + 1, j + 1), idx(T, i, j + 1)])
            faces.append([idx(Bo, i, j), idx(Bo, i, j + 1), idx(Bo, i + 1, j + 1), idx(Bo, i + 1, j)])
    # walls
    for i in range(RR - 1):
        for j in (0, NC - 1):
            q = [idx(T, i, j), idx(Bo, i, j), idx(Bo, i + 1, j), idx(T, i + 1, j)]
            faces.append(q if j == 0 else q[::-1])
    for i in (0, RR - 1):
        for j in range(NC - 1):
            q = [idx(T, i, j), idx(T, i, j + 1), idx(Bo, i, j + 1), idx(Bo, i, j)]
            faces.append(q if i == 0 else q[::-1])
nm = bpy.data.meshes.new('Nails_R'); nm.from_pydata([list(v) for v in verts], [], faces); nm.update()
bm2 = bmesh.new(); bm2.from_mesh(nm); bmesh.ops.recalc_face_normals(bm2, faces=bm2.faces); bm2.to_mesh(nm); bm2.free()
for p in nm.polygons: p.use_smooth = True
a = nm.attributes.new('nail_s', 'FLOAT', 'POINT'); a.data.foreach_set('value', svals)
no = bpy.data.objects.new('Nails_R', nm); bpy.context.scene.collection.objects.link(no)
# skinning: each nail -> its distal bone
vg = {f: no.vertex_groups.new(name=f'finger{f}-3.R') for f in range(1, 6)}
per = len(verts) // 5
for f in range(1, 6): vg[f].add(list(range((f - 1) * per, f * per)), 1.0, 'REPLACE')
no.parent = arm; mo = no.modifiers.new('Armature', 'ARMATURE'); mo.object = arm
uvl = nm.uv_layers.new(name='UVMap')
uvs = np.array([[svals[l.vertex_index] / 1.2, (rvals[l.vertex_index] + 1) / 2] for l in nm.loops]); uvl.data.foreach_set('uv', uvs.ravel())
# skin under the plate: sink slightly so nail fold wraps the plate
pl = np.zeros(len(co))
for i, v in enumerate(me.vertices):
    if nail[i] > 0.3: v.co = Vector(co[i] - nor[i] * 0.00012 * min(1, (nail[i] - 0.3) / 0.4))
me.update()
bpy.ops.wm.save_as_mainfile(filepath="/home/claude/work/hand/hand_B.blend")
print('nail verts', len(verts))
