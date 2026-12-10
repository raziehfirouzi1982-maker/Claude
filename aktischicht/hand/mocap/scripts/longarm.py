import bpy, bmesh, numpy as np
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath='/home/claude/work/out2/hand_rigged.blend')
for S in 'RL':
    ob = bpy.data.objects['Hand_' + S]; arm = bpy.data.objects['HandRig_' + S]
    B = arm.data.bones; a = (B['lowerarm01.' + S].head_local - B['wrist.' + S].head_local).normalized()
    me = ob.data; bm = bmesh.new(); bm.from_mesh(me)
    dl = bm.verts.layers.deform.verify(); uvl = bm.loops.layers.uv['Bake']
    gi = ob.vertex_groups['lowerarm01.' + S].index
    t = {v: v.co.dot(a) for v in bm.verts}; tmax = max(t.values())
    cap = [f for f in bm.faces if all(t[v] > tmax - 0.0125 for v in f.verts)]
    bmesh.ops.delete(bm, geom=cap, context='FACES_ONLY')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    edges = [e for e in bm.edges if e.is_boundary]
    ring = list({v for e in edges for v in e.verts})
    tb = np.mean([v.co.dot(a) for v in ring]); c0 = sum((v.co for v in ring), Vector()) / len(ring)
    uvmap = {}
    for v in ring:
        for l in v.link_loops: uvmap[v.index] = l[uvl].uv.copy(); break
    cur = edges
    for k in range(1, 13):
        r = bmesh.ops.extrude_edge_only(bm, edges=cur)
        nv = [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]
        ne = [e for e in r['geom'] if isinstance(e, bmesh.types.BMEdge) and e.is_boundary]
        for v in nv:
            ax_c = c0 + a * (k * 0.022)
            rad = v.co - (c0 + a * (v.co - c0).dot(a))
            v.co = ax_c + rad * (1 + 0.012 * 1) 
            for g in list(v[dl].keys()): del v[dl][g]
            v[dl][gi] = 1.0
        cur = ne
    # cap end
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=500)
    # UVs: new faces copy the nearest ring UVs (uniform skin strip)
    ring_co = np.array([v.co[:] for v in ring]); ring_uv = [uvmap.get(v.index, Vector((0, 0))) for v in ring]
    # a single clean forearm skin UV for the whole extension
    mid = min((v for v in bm.verts if v.link_loops), key=lambda v: abs(v.co.dot(a) - tb * 0.6) + 0.5 * abs(v.co.z - 0.03))
    clean = mid.link_loops[0][uvl].uv.copy()
    for f in bm.faces:
        if all(v.co.dot(a) > tb + 0.001 for v in f.verts):
            for l in f.loops:
                p = l.vert.co - a * (l.vert.co.dot(a) - tb)
                l[uvl].uv = clean
    for f in bm.faces: f.smooth = True
    bm.to_mesh(me); bm.free()
    print(S, 'extended')
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/work/track/hand_longarm.blend')
