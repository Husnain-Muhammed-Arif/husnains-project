"""Cut the skin of the left shoulder and upper arm out of the BodyParts3D 3.0 skin and divide it into areas.

blender --background --factory-startup --python scripts/export_arm_skin.py -- skin.stl models_folder out.glb

models_folder is public/models: the bones and muscles of the region, and the skin of the hand and forearm, must be there.
The surface is not reshaped. Each spot belongs to the area of the muscle or bone right under it, so the borders
are approximate: real skin has no sharp borders. The skin starts exactly where that of the forearm ends (CUT_Z).

The color of each point: R is how pale the skin is. G + B is which nerve feels it, as (place in NERVES + 1) / 10,
in two halves because one number cannot be more than 1. 0: a nerve that is in none of our models (supraclavicular,
intercostobrachial, and those of the chest wall and back).
"""
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

CUT_Z = 1.10  # metres, the same as in export_skin.py
ELBOW_Z = 0.985  # when the forearm is not open, the skin goes on to here: below the tendons and vessels of this region
CHEST_Z = 1.13  # the skin of the chest and back ends here. Higher up, the arm lies against the chest and their skin is one
NECK = lambda co: 1.372 + 0.33 * (co[1] + 0.13)  # it ends above here: over the collarbone in front, higher at the back
# These continue the list NERVES in export_skin.py. The same order as SKIN_NERVES in src/injury/effects.js.
FOREARM = {"medial-antebrachial-cutaneous": 8}
NERVES = {**FOREARM, "superior-lateral-brachial-cutaneous": 10, "inferior-lateral-brachial-cutaneous": 11,
          "posterior-brachial-cutaneous": 12, "medial-brachial-cutaneous": 13}
UNDER = {
    "skin-shoulder": ["deltoid"],
    "skin-arm-front": ["biceps-brachii", "brachialis", "coracobrachialis"],
    "skin-arm-back": ["triceps-brachii"],
    "skin-chest": ["pectoralis-major", "pectoralis-minor", "subclavius", "clavicle"],
    "skin-shoulder-blade": ["trapezius", "supraspinatus", "infraspinatus", "teres-minor", "teres-major", "latissimus-dorsi",
                            "rhomboid-major", "rhomboid-minor", "levator-scapulae", "scapula"],
}
AREA_OF = {part: area for area, parts in UNDER.items() for part in parts}
stl, models, out_glb = sys.argv[sys.argv.index("--") + 1:]


def load(path):
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.import_scene.gltf(filepath=path)
    found = {}
    for o in bpy.context.selected_objects:
        if o.type != "MESH":
            continue
        o.data.calc_loop_triangles()
        co = np.array([o.matrix_world @ v.co for v in o.data.vertices])
        found[o["partId"]] = (co, np.array([t.vertices for t in o.data.loop_triangles]), o)
    return found


def pieces(tris, count):
    """The number of the piece each triangle belongs to."""
    label = np.arange(count)
    while True:
        low = label[tris].min(axis=1)
        new = label.copy()
        for i in range(3):
            np.minimum.at(new, tris[:, i], low)
        new = new[new]
        if (new == label).all():
            return label[tris[:, 0]]
        label = new


for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
arm = f"{models}/left-upper-arm"
inside = {**load(f"{arm}/bones.glb"), **load(f"{arm}/muscles.glb")}
print("NOT IN AN AREA", sorted(set(inside) - set(AREA_OF)))
humerus = inside["humerus"][0]
top, low = humerus[:, 2].max(), humerus[:, 2].min()
points, tris, owner = [], [], []
for part, (p, t, _) in inside.items():
    if part in AREA_OF:
        tris += (t + sum(map(len, points))).tolist()
        points.append(p)
        owner += [AREA_OF[part]] * len(t)
under = BVHTree.FromPolygons(np.concatenate(points).tolist(), tris)

# The edge of the forearm skin, to continue its shading and color there.
seam = KDTree(100000)
seam_normal, seam_pale = [], []
for part, (p, _, o) in load(f"{models}/left-hand/skin.glb").items():
    normals, color = o.data.corner_normals, o.data.color_attributes[0]
    corner = {l.vertex_index: l.index for l in o.data.loops}
    for i in np.nonzero(p[:, 2] > CUT_Z - 1e-5)[0]:
        i = int(i)
        seam.insert(p[i], len(seam_normal))
        seam_normal.append((o.matrix_world.to_3x3() @ normals[corner[i]].vector).normalized())
        seam_pale.append(color.data[i if color.domain == "POINT" else corner[i]].color[0])
seam.balance()
print("SEAM", len(seam_normal))
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)

# --- Skin ---
bpy.ops.wm.stl_import(filepath=stl, forward_axis="Y", up_axis="Z")
source = bpy.context.selected_objects[0].data
co = np.zeros(len(source.vertices) * 3)
source.vertices.foreach_get("co", co)
co = co.reshape(-1, 3) * 0.001
source.calc_loop_triangles()
tris = np.zeros(len(source.loop_triangles) * 3, dtype=int)
source.loop_triangles.foreach_get("vertices", tris)
tris = tris.reshape(-1, 3)
bpy.data.objects.remove(bpy.context.selected_objects[0])
mid = co[tris].mean(axis=1)
tris = tris[(mid[:, 0] > -0.03) & (mid[:, 0] < 0.33) & (mid[:, 2] > CUT_Z - 0.04) & (mid[:, 2] < 1.50)]
# The skin has an inner and an outer surface. The outer one reaches furthest out.
piece = pieces(tris, len(co))
tris = tris[piece == piece[co[tris][:, :, 0].max(axis=1).argmax()]]
used, tris = np.unique(tris, return_inverse=True)
bm = bmesh.new()
verts = [bm.verts.new(c) for c in co[used]]
for t in tris.reshape(-1, 3):
    bm.faces.new([verts[i] for i in t])
bm.normal_update()
print("SOURCE TRIS", len(bm.faces))


def everything():
    return bm.verts[:] + bm.edges[:] + bm.faces[:]


# Smooth shading of the whole skin, from before the cuts, so no seam shows.
smooth = bm.verts.layers.float_vector.new("smooth")
for v in bm.verts:
    v[smooth] = v.normal
bmesh.ops.bisect_plane(bm, geom=everything(), plane_co=(0, 0, CUT_Z), plane_no=(0, 0, 1), clear_inner=True)
bmesh.ops.bisect_plane(bm, geom=everything(), plane_co=(0.002, 0, 0), plane_no=(1, 0, 0), clear_inner=True)
bmesh.ops.bisect_plane(bm, geom=everything(), plane_co=(0, 0, NECK((0, 0, 0))), plane_no=(0, -0.33, 1), clear_outer=True)
bmesh.ops.bisect_plane(bm, geom=everything(), plane_co=(0, 0, CHEST_Z), plane_no=(0, 0, 1))
# Below CHEST_Z the arm and the chest are apart: only the arm goes on.
chest = {f for f in bm.faces if f.calc_center_median().z < CHEST_Z}
seen = set()
for first in list(chest):
    if first in seen:
        continue
    group, stack = [], [first]
    seen.add(first)
    while stack:
        f = stack.pop()
        group.append(f)
        for e in f.edges:
            for g in e.link_faces:
                if g in chest and g not in seen:
                    seen.add(g)
                    stack.append(g)
    xs = [v.co.x for f in group for v in f.verts]
    print("BELOW", len(group), round(min(xs), 3), round(max(xs), 3))
    if min(xs) < 0.09:
        bmesh.ops.delete(bm, geom=group, context="FACES")
bmesh.ops.triangulate(bm, faces=bm.faces)

# --- Areas ---
line = [humerus[abs(humerus[:, 2] - z) < 0.01].mean(axis=0) for z in (low + 0.06, top - 0.06)]
way = (line[1] - line[0]) / (line[1][2] - line[0][2])


def around(p):
    """Where a point is around the humerus. 0: outer side, 90: front, -90: back, 180: inner side."""
    off = p - (line[0] + (p[2] - line[0][2]) * way)
    return np.degrees(np.arctan2(-off[1], off[0])), off


# The arm hangs against the chest, so the armpit is a fold: the edges that are bent inward, between the arm and the chest.
fold = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle_signed() < -0.35
        and all(0.135 < v.co.x < 0.185 and CHEST_Z < v.co.z < 1.25 for v in e.verts)]
crease = KDTree(len(fold))
for i, e in enumerate(fold):
    crease.insert((e.verts[0].co + e.verts[1].co) / 2, i)
crease.balance()
low_fold, high_fold = min(v.co.z for e in fold for v in e.verts), max(v.co.z for e in fold for v in e.verts)
print("FOLD", len(fold), round(low_fold, 3), round(high_fold, 3))


def area_at(p, n):
    if crease.find(Vector(p))[2] < 0.02:
        return "skin-armpit"
    area = owner[under.find_nearest(Vector(p))[2]]
    if area.startswith("skin-arm-") and n[0] > 0.2 and p[0] < 0.163:  # the side of the chest, opposite the arm
        return "skin-chest" if p[1] < -0.05 else "skin-shoulder-blade"
    return area


def nerve_at(p, area):
    """The nerve that usually feels this point. Borders vary between people."""
    middle = (top + low) / 2
    turn = around(p)[0]
    if area == "skin-shoulder":
        return "superior-lateral-brachial-cutaneous" if p[2] < top - 0.045 else None
    if area not in ("skin-arm-front", "skin-arm-back"):
        return None
    if -50 < turn < 50:
        return "superior-lateral-brachial-cutaneous" if p[2] > middle else "inferior-lateral-brachial-cutaneous"
    if 50 <= turn < 125:
        return "medial-antebrachial-cutaneous"
    if -135 < turn <= -50:
        return "posterior-brachial-cutaneous"
    return "medial-brachial-cutaneous" if p[2] < middle + 0.02 else None


def smooth_vote(marks, centres, sizes, reach):
    """Smooth borders: each triangle follows most of the skin around it, measured by surface."""
    tree = KDTree(len(centres))
    for i, c in enumerate(centres):
        tree.insert(c, i)
    tree.balance()
    new = []
    for c in centres:
        votes = {}
        for _, i, d in tree.find_range(c, reach):
            votes[marks[i]] = votes.get(marks[i], 0) + sizes[i] * (1 - (d / reach) ** 2)
        new.append(max(sorted(votes, key=str), key=votes.get))
    return new


def divide(reach):
    bm.faces.ensure_lookup_table()
    centres = [f.calc_center_median() for f in bm.faces]
    sizes = [f.calc_area() for f in bm.faces]
    area = smooth_vote([area_at(np.array(c), f.normal) for c, f in zip(centres, bm.faces)], centres, sizes, reach)
    return area, smooth_vote([nerve_at(np.array(c), a) for c, a in zip(centres, area)], centres, sizes, reach)


# Finer triangles only along the borders. The new points lie on the old flat triangles, so the shape stays the same.
for _ in range(3):
    area, feels = divide(0.014)
    marks = {f: (a, n) for f, a, n in zip(bm.faces, area, feels)}
    border = {v for v in bm.verts if len({marks[f] for f in v.link_faces}) > 1}
    edges = [e for e in bm.edges if any(v in border for v in e.verts) and e.calc_length() > 0.0012]
    bmesh.ops.subdivide_edges(bm, edges=edges, cuts=1)
    bmesh.ops.triangulate(bm, faces=bm.faces)
area, feels = divide(0.014)

bm.verts.index_update()
places = [v.co.copy() for v in bm.verts]
normals = [v[smooth].normalized() for v in bm.verts]
pale, joined = [], 0
for i, co in enumerate(places):
    _, off = around(np.array(co))
    # Only the arm, not the side of the chest, and fading out toward the shoulder.
    close = np.clip((co.x - 0.156) / 0.012, 0, 1) * np.clip((1.27 - co.z) / 0.10, 0, 1)
    own = 0.45 * float(np.clip(0.5 + (-off[0] - 0.6 * off[1]) / 0.05, 0, 1)) * float(close)
    _, j, far = seam.find(co)
    if co.z < CUT_Z + 1e-5 and far < 1e-4:
        normals[i] = seam_normal[j]
        joined += 1
    # The forearm's paleness fades out upward, and only on the arm: the chest must join the skin below it without a line.
    part = float(np.clip((co.z - CUT_Z) / 0.05, 0, 1))
    pale.append(own * part + seam_pale[j] * (1 - part) * float(np.clip((co.x - 0.15) / 0.01, 0, 1)))
edge = sum(1 for c in places if c.z < CUT_Z + 1e-5)
print("JOINED TO THE FOREARM", joined, "of", edge)
faces = [[v.index for v in f.verts] for f in bm.faces]
bm.free()

for name in sorted(set(area)):
    # A point on the border between two nerves is used twice, once for each.
    chosen = [[(i, NERVES.get(n, 0)) for i in f] for f, a, n in zip(faces, area, feels) if a == name]
    used = sorted({i for f in chosen for i in f})
    local = {old: new for new, old in enumerate(used)}
    me = bpy.data.meshes.new(name)
    me.from_pydata([places[i] for i, _ in used], [], [[local[i] for i in f] for f in chosen])
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.normals_split_custom_set_from_vertices([normals[i] for i, _ in used])
    color = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    color.data.foreach_set("color", [c for i, n in used for c in (pale[i], min(n, 10) / 10, max(n - 10, 0) / 10, 1)])
    me.color_attributes.active_color = color
    obj = bpy.data.objects.new(f"export:{name}", me)
    obj["partId"] = name
    bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    print("AREA", name, len(chosen), "triangles, nerves", sorted({str(n) for a, n in zip(area, feels) if a == name}))

# The skin over the elbow, copied from the file of the forearm. The app shows it only when the forearm is not open
# ("alone"), or the same skin would be there twice.
elbow = load(f"{models}/left-hand/skin.glb")
for part, (_, _, o) in elbow.items():
    if part not in ("skin-forearm-front", "skin-forearm-back"):
        bpy.data.objects.remove(o)
        continue
    piece = bmesh.new()
    piece.from_mesh(o.data)
    piece.transform(o.matrix_world)
    o.matrix_world = Matrix.Identity(4)
    shade = piece.verts.layers.float_vector.new("shade")
    piece.verts.ensure_lookup_table()
    for l in o.data.loops:
        piece.verts[l.vertex_index][shade] = o.data.corner_normals[l.index].vector
    bmesh.ops.bisect_plane(piece, geom=piece.verts[:] + piece.edges[:] + piece.faces[:], plane_co=(0, 0, ELBOW_Z), plane_no=(0, 0, 1), clear_inner=True)
    bmesh.ops.triangulate(piece, faces=piece.faces)
    keep = [v[shade].normalized() for v in piece.verts]
    piece.to_mesh(o.data)
    piece.free()
    o.data.normals_split_custom_set_from_vertices(keep)
    # Above the elbow and just below it. The name is that of the arm: the forearm is another region.
    o["partId"] = part.replace("forearm", "arm")
    o["alone"] = True
    o.name = f"alone:{o['partId']}"
    print("ELBOW", o["partId"], len(o.data.polygons))
for o in bpy.data.objects:
    o.select_set(o.type == "MESH")

bpy.ops.export_scene.gltf(filepath=out_glb, export_format="GLB", use_selection=True, export_extras=True,
                          export_animations=False, export_materials="NONE", export_texcoords=False,
                          export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True)
print("EXPORTED", len(faces), "triangles", os.path.getsize(out_glb) // 1024, "KB")
