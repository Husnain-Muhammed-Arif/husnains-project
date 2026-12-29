"""Cut the left hand and forearm out of the BodyParts3D 3.0 skin and divide it into areas.

blender --background --factory-startup --python scripts/export_skin.py -- skin.stl bones.glb out.glb

The surface is not reshaped. The borders between areas are worked out from the nearest bone,
so they are approximate: real skin has no sharp borders.

The color of each point holds two numbers for the app: R is how pale the skin is (palm side), and
G is which nerve feels it, as (place in NERVES + 1) / 10. Triangles on a border get their own points.
"""
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree

CUT_Z = 1.10  # metres, same height as the vessels and nerves
MIN_X = 0.15
FINGERS = {"1": "thumb", "2": "index", "3": "middle", "4": "ring", "5": "little"}
# The same order as SKIN_NERVES in src/injury/effects.js.
NERVES = ["median-palmar-branch", "median-digital-branches", "superficial-radial-nerve", "ulnar-palmar-branch",
          "ulnar-dorsal-branch", "ulnar-superficial-branch", "lateral-antebrachial-cutaneous",
          "medial-antebrachial-cutaneous", "posterior-antebrachial-cutaneous"]
stl, bones_glb, out_glb = sys.argv[sys.argv.index("--") + 1:]

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete()

# --- Bones: where each one is and which way it points ---
bpy.ops.import_scene.gltf(filepath=bones_glb)
bones = {o["partId"]: np.array([o.matrix_world @ v.co for v in o.data.vertices])
         for o in bpy.context.selected_objects if o.type == "MESH"}
print("BONES", len(bones))
tree = KDTree(sum(len(p) for p in bones.values()))
owner = []
for bone_id, points in bones.items():
    for p in points:
        tree.insert(p, len(owner))
        owner.append(bone_id)
tree.balance()


def axis(points):
    """Middle, direction (pointing up the arm) and half length of a long bone."""
    mid = points.mean(axis=0)
    d = np.linalg.svd(points - mid, full_matrices=False)[2][0]
    d = d if d[2] > 0 else -d
    t = (points - mid) @ d
    return mid, d, t.min(), t.max()


axes = {k: axis(p) for k, p in bones.items()}


def front(n):
    """Point a direction toward the palm side, which is -Y in Blender."""
    return n if n[1] < 0 else -n


palm = np.vstack([bones[f"metacarpal-{n}"] for n in "2345"])
palm_mid = palm.mean(axis=0)
palm_n = front(np.linalg.svd(palm - palm_mid, full_matrices=False)[2][2])
r_mid, r_dir = axes["radius"][:2]
u_mid, u_dir = axes["ulna"][:2]
# The thumb is turned: its pad faces across the palm.
thumb = bones["distal-phalanx-1"]
thumb_n = np.linalg.svd(thumb - thumb.mean(axis=0), full_matrices=False)[2][2]
toward = bones["metacarpal-2"].mean(axis=0) - thumb.mean(axis=0) + 0.03 * palm_n
thumb_n = thumb_n if thumb_n @ toward > 0 else -thumb_n


def describe(p):
    """Area name, and how far (metres) the point is in front of (+) or behind (-) the bones."""
    bone = owner[tree.find(Vector(p))[1]]
    if bone in ("radius", "ulna"):
        r = r_mid + r_dir * ((p[2] - r_mid[2]) / r_dir[2])
        u = u_mid + u_dir * ((p[2] - u_mid[2]) / u_dir[2])
        n = front(np.cross(r - u, r_dir + u_dir))
        depth = (p - (r + u) / 2) @ (n / np.linalg.norm(n))
        return ("skin-forearm-front" if depth > 0 else "skin-forearm-back"), depth
    if "phalanx" in bone:
        number = bone[-1]
        mid, d, low, high = axes[bone]
        along = (high - (p - mid) @ d) / (high - low)  # 0 at the knuckle, 1 at the far end
        # The webs between the fingers reach almost halfway along the first finger bone.
        start = 0.05 if number == "1" else 0.4
        if not bone.startswith("proximal") or along > start:
            on_axis = mid + d * ((p - mid) @ d)
            return f"skin-{FINGERS[number]}", (p - on_axis) @ (thumb_n if number == "1" else palm_n)
    depth = (p - palm_mid) @ palm_n
    return ("skin-palm" if depth > 0 else "skin-back-of-hand"), depth



def thumb_side(p, bone):
    """How far (metres) the point is toward the thumb from the long axis of a bone."""
    mid, d = axes[bone][:2]
    side = bones["metacarpal-2"].mean(axis=0) - bones["metacarpal-5"].mean(axis=0)
    side = side - d * (side @ d)
    return (p - mid) @ (side / np.linalg.norm(side))


def nerve_at(p, name):
    """The nerve that usually feels this point. Borders vary between people."""
    _, depth = describe(p)
    if "forearm" in name:
        r = r_mid + r_dir * ((p[2] - r_mid[2]) / r_dir[2])
        u = u_mid + u_dir * ((p[2] - u_mid[2]) / u_dir[2])
        across = (p - (r + u) / 2) @ (r - u) / ((r - u) @ (r - u))  # 0.5 at the radius, -0.5 at the ulna
        if name == "skin-forearm-back" and -0.35 < across < 0.45:
            return "posterior-antebrachial-cutaneous"
        return "lateral-antebrachial-cutaneous" if across > 0 else "medial-antebrachial-cutaneous"
    if name == "skin-palm":
        return "median-palmar-branch" if thumb_side(p, "metacarpal-4") > 0 else "ulnar-palmar-branch"
    if name == "skin-back-of-hand":
        return "superficial-radial-nerve" if thumb_side(p, "metacarpal-4") > 0 else "ulnar-dorsal-branch"
    number = next(n for n, finger in FINGERS.items() if name == f"skin-{finger}")
    bone = owner[tree.find(Vector(p))[1]]
    mid, d, low, high = axes[f"distal-phalanx-1" if number == "1" else f"middle-phalanx-{number}"]
    past_middle = (p - mid) @ d < (low if number == "1" else (low + high) / 2) + (0.012 if number == "1" else 0)
    ring_or_little = bone if bone[-1] == number else f"proximal-phalanx-{number}"
    ulnar = number == "5" or (number == "4" and thumb_side(p, ring_or_little) < 0)
    if depth > 0 or past_middle:  # the palm side, and the back of the fingertip
        return "ulnar-superficial-branch" if ulnar else "median-digital-branches"
    return "ulnar-dorsal-branch" if ulnar else "superficial-radial-nerve"


# --- Skin ---
bpy.ops.object.select_all(action="DESELECT")
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
bpy.ops.wm.stl_import(filepath=stl, forward_axis="Y", up_axis="Z")
source = bpy.context.selected_objects[0]
mesh = source.data
mesh.transform(Matrix.Scale(0.001, 4))

bm = bmesh.new()
bm.from_mesh(mesh)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x < MIN_X or v.co.z > CUT_Z + 0.08 or v.co.z < 0.6],
                 context="VERTS")
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
                       plane_co=(0, 0, CUT_Z), plane_no=(0, 0, 1), clear_outer=True)

# The skin has an inner and an outer surface. The outer one reaches furthest out.
seen, pieces = set(), []
for start_vert in bm.verts:
    if start_vert in seen:
        continue
    stack, piece = [start_vert], []
    seen.add(start_vert)
    while stack:
        v = stack.pop()
        piece.append(v)
        for e in v.link_edges:
            other = e.other_vert(v)
            if other not in seen:
                seen.add(other)
                stack.append(other)
    pieces.append(piece)
keep = set(max((p for p in pieces if len(p) > 1000), key=lambda p: max(v.co.x for v in p)))
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v not in keep], context="VERTS")
print("SOURCE TRIS", len(bm.faces))

# Cut each triangle into four flat ones, only to get finer borders. The shape stays the same.
bm.normal_update()
bmesh.ops.triangulate(bm, faces=bm.faces)
normal_of = bm.verts.layers.float_vector.new("smooth")
for v in bm.verts:
    v[normal_of] = v.normal
bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=1, use_grid_fill=True)
bmesh.ops.triangulate(bm, faces=bm.faces)
bm.faces.ensure_lookup_table()



def tidy(marks):
    """Tidy ragged borders: each triangle follows most of its neighbours."""
    for _ in range(6):
        new = list(marks)
        for f in bm.faces:
            near = [marks[g.index] for v in f.verts for g in v.link_faces]
            new[f.index] = max(sorted(set(near)), key=near.count)
        marks = new
    return marks


area = tidy([describe(np.array(f.calc_center_median()))[0] for f in bm.faces])
feels = tidy([nerve_at(np.array(f.calc_center_median()), area[f.index]) for f in bm.faces])
for nerve in NERVES:
    print("NERVE", nerve, feels.count(nerve), sorted({a for a, n in zip(area, feels) if n == nerve}))

verts = list(bm.verts)
normals = [v[normal_of].normalized() for v in verts]
places = [v.co.copy() for v in verts]
# 1 on the palm side, 0 on the back. The app uses it for the paler color of the palm.
paler = []
for co in places:
    name, depth = describe(np.array(co))
    paler.append(float(np.clip(depth / 0.012 + 0.5, 0, 1)) * (0.45 if "forearm" in name else 1))
index = {v: i for i, v in enumerate(verts)}
faces = [[index[v] for v in f.verts] for f in bm.faces]
bm.free()
bpy.data.objects.remove(source)

for name in sorted(set(area)):
    # A point on the border between two nerves is used twice, once for each.
    chosen = [[(i, NERVES.index(n)) for i in f] for f, a, n in zip(faces, area, feels) if a == name]
    used = sorted({i for f in chosen for i in f})
    local = {old: new for new, old in enumerate(used)}
    me = bpy.data.meshes.new(name)
    me.from_pydata([places[i] for i, _ in used], [], [[local[i] for i in f] for f in chosen])
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    # Normals of the whole skin, so no seam shows between areas.
    me.normals_split_custom_set_from_vertices([normals[i] for i, _ in used])
    color = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    color.data.foreach_set("color", [c for i, n in used for c in (paler[i], (n + 1) / 10, 0, 1)])
    me.color_attributes.active_color = color
    obj = bpy.data.objects.new(f"export:{name}", me)
    obj["partId"] = name
    bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    print("AREA", name, len(chosen))

bpy.ops.export_scene.gltf(filepath=out_glb, export_format="GLB", use_selection=True, export_extras=True,
                          export_animations=False, export_materials="NONE", export_texcoords=False,
                          export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True)
print("EXPORTED", len(faces), "triangles", os.path.getsize(out_glb) // 1024, "KB")
