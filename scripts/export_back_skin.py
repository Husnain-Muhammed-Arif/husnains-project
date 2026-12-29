"""Cut the skin of the back that no other region has out of the BodyParts3D 3.0 skin: the back of the head and neck, and the
skin over the sacrum.

blender --background --factory-startup --python scripts/export_back_skin.py -- skin.stl models_folder out.glb

models_folder is public/models. The skin of the chest and abdomen must be there: their areas of the back are copied into this
file, marked "alone", so the app shows them only when the region they come from is not open. The new skin starts at exactly the
edges where those two end, with the same shading, so no seam shows. Over the sacrum it is the sacral triangle (Moore 2, "Surface
Anatomy of Vertebral Column"): from the dimples over the iliac spines to the top of the intergluteal cleft.
The surface is not reshaped, and all borders are approximate. Afterwards run node scripts/drop_flat.mjs on the new file.
"""
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree

NECK_PLANE = ((0, 0, 1.372 + 0.33 * 0.13), (0, -0.33, 1))  # the same as in export_arm_skin.py
CENTRE_Y = -0.095  # the same as in export_abdomen_skin.py
CLEFT_Z = 0.862  # the top of the intergluteal cleft
SHARED = {"chest": ("skin-shoulder", "skin-armpit", "skin-shoulder-blade", "skin-chest-side", "skin-mid-back"), "abdomen": ("skin-lower-back", "skin-flank")}
stl, models, out_glb = sys.argv[sys.argv.index("--") + 1:]

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
shared = []
for region, names in SHARED.items():
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f"{models}/{region}/skin.glb")
    for o in [o for o in bpy.data.objects if o not in before]:
        # The left side of the shoulder is a copy there already: it belongs to the shoulder region.
        if o.type != "MESH" or o["partId"] not in names:
            bpy.data.objects.remove(o)
            continue
        others = ([o["alone"]] if "alone" in o else []) + [region] + (["abdomen"] if o["partId"] in ("skin-mid-back", "skin-chest-side") else [])
        shared.append((o, ",".join(others)))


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


bpy.ops.object.select_all(action="DESELECT")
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
tris = tris[(abs(mid[:, 0]) < 0.33) & (mid[:, 2] > 0.78) & (mid[:, 2] < 1.70)]
# The skin has an inner and an outer surface. The outer one reaches furthest out at the shoulder.
piece = pieces(tris, len(co))
high = (co[tris].mean(axis=1)[:, 2] > 1.2) & (co[tris].mean(axis=1)[:, 2] < 1.4)
tris = tris[piece == piece[np.where(high, co[tris][:, :, 0].max(axis=1), 0).argmax()]]
used, tris = np.unique(tris, return_inverse=True)
bm = bmesh.new()
verts = [bm.verts.new(c) for c in co[used]]
for t in tris.reshape(-1, 3):
    bm.faces.new([verts[i] for i in t])
bm.normal_update()
print("SOURCE TRIS", len(bm.faces))
# Smooth shading of the whole skin, from before the cuts, so no seam shows.
smooth = bm.verts.layers.float_vector.new("smooth")
for v in bm.verts:
    v[smooth] = v.normal


def cut(faces, at, normal, **clear):
    faces = list(faces)
    geom = faces + list({e for f in faces for e in f.edges}) + list({v for f in faces for v in f.verts})
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=at, plane_no=normal, **clear)


def turn_of(c):
    return abs(np.degrees(np.arctan2(c.x, -(c.y - CENTRE_Y))))  # 0: front, 180: back


def trunk_end(c):
    """Where the skin of the abdomen ends. The same as end_z in export_abdomen_skin.py."""
    front = float(np.interp(abs(c.x), [0.03, 0.05, 0.113], [0.852, 0.858, 0.905]))
    return float(np.interp(turn_of(c), [66, 100, 128, 180], [front, 0.946, 0.948, 0.930]))


def trim(how):
    """Take away the skin where how(point) is negative, with a smooth edge: the triangles across it are cut exactly there."""
    over = {v: how(v.co) for v in bm.verts}
    new = []
    for e in [e for e in bm.edges if over[e.verts[0]] * over[e.verts[1]] < 0]:
        a, b = e.verts
        t = min(0.97, max(0.03, over[a] / (over[a] - over[b])))
        v = bmesh.utils.edge_split(e, a, t)[1]
        over[v] = 0
        v[smooth] = a[smooth].lerp(b[smooth], t).normalized()
        new.append(v)
    bmesh.ops.connect_verts(bm, verts=new, check_degenerate=True)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if min(over[v] for v in f.verts) < 0], context="FACES")


# The chest and shoulder regions have everything between the neck and the end of the abdomen.
cut(bm.faces, *NECK_PLANE)
plane = Vector(NECK_PLANE[1])
above = lambda c: (c - Vector(NECK_PLANE[0])).dot(plane)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if above(f.calc_center_median()) < 0 and f.calc_center_median().z > 0.97], context="FACES")
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z < 0.83 or (f.calc_center_median().z < 1 and f.calc_center_median().y < -0.03)], context="FACES")
trim(lambda c: 1 if c.z > 1.2 else trunk_end(c) - c.z)
# The sacral triangle, with a round point.
trim(lambda c: 1 if c.z > 1.2 else c.z - float(np.interp(abs(c.x), [0, 0.006, 0.018, 0.058, 0.066], [CLEFT_Z, CLEFT_Z + 0.002, CLEFT_Z + 0.013, 0.924, 0.944])))
# Behind the ear and the front edge of the trapezius, and up to the crown.
trim(lambda c: 1 if c.z < 1.2 else c.y - float(np.interp(c.z, [1.38, 1.42, 1.47, 1.50, 1.54, 1.60], [-0.075, -0.072, -0.066, -0.058, -0.056, -0.056])))
trim(lambda c: 1 if c.z < 1.2 else 1.585 - c.z)
left = set(bm.faces)
while left:
    group, stack = [], [left.pop()]
    while stack:
        f = stack.pop()
        group.append(f)
        for g in {g for e in f.edges for g in e.link_faces} & left:
            left.discard(g)
            stack.append(g)
    print("PIECE", len(group), [round(v, 3) for v in group[0].calc_center_median()])
    if len(group) < 50:
        bmesh.ops.delete(bm, geom=group, context="FACES")
bmesh.ops.triangulate(bm, faces=bm.faces)


def area_at(c, n):
    if c.z < 1.2:
        return "skin-sacral"
    # The superior nuchal line, from the external occipital protuberance to behind the ear.
    return "skin-occiput" if c.z > float(np.interp(abs(c.x), [0, 0.03, 0.065], [1.522, 1.518, 1.500])) else "skin-nape"


def divide(reach):
    """Smooth borders: each triangle follows most of the skin around it, measured by surface."""
    bm.faces.ensure_lookup_table()
    centres = [f.calc_center_median() for f in bm.faces]
    sizes = [f.calc_area() for f in bm.faces]
    marks = [area_at(c, f.normal) for c, f in zip(centres, bm.faces)]
    tree = KDTree(len(centres))
    for i, c in enumerate(centres):
        tree.insert(c, i)
    tree.balance()
    new = []
    for i, c in enumerate(centres):
        votes = {}
        for _, j, d in tree.find_range(c, reach):
            votes[marks[j]] = votes.get(marks[j], 0) + sizes[j] * (1 - (d / reach) ** 2)
        new.append(max(sorted(votes), key=votes.get) if votes else marks[i])
    return new


# Finer triangles only along the borders. The new points lie on the old flat triangles, so the shape stays the same.
for _ in range(3):
    marks = dict(zip(bm.faces, divide(0.014)))
    border = {v for v in bm.verts if len({marks[f] for f in v.link_faces}) > 1}
    edges = [e for e in bm.edges if any(v in border for v in e.verts) and e.calc_length() > 0.0012]
    bmesh.ops.subdivide_edges(bm, edges=edges, cuts=1)
    bmesh.ops.triangulate(bm, faces=bm.faces)
area = divide(0.014)

bm.verts.index_update()
places = [v.co.copy() for v in bm.verts]
normals = [v[smooth].normalized() for v in bm.verts]
faces = [[v.index for v in f.verts] for f in bm.faces]
bm.free()

for name in sorted(set(area)):
    chosen = [f for f, a in zip(faces, area) if a == name]
    used = sorted({i for f in chosen for i in f})
    local = {old: new for new, old in enumerate(used)}
    me = bpy.data.meshes.new(name)
    me.from_pydata([places[i] for i in used], [], [[local[i] for i in f] for f in chosen])
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.normals_split_custom_set_from_vertices([normals[i] for i in used])
    # Not pale, and felt by nerves that Injury mode does not know here: see export_arm_skin.py.
    color = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    color.data.foreach_set("color", [0, 0, 0, 1] * len(used))
    me.color_attributes.active_color = color
    obj = bpy.data.objects.new(f"export:{name}", me)
    obj["partId"] = name
    bpy.context.collection.objects.link(obj)
    print("AREA", name, len(chosen), "triangles")
for o, others in shared:
    o["alone"] = others
    o.name = f"alone:{o['partId']}"
    print("SHARED", o["partId"], others, len(o.data.polygons))
for o in bpy.data.objects:
    o.select_set(o.type == "MESH")

bpy.ops.export_scene.gltf(filepath=out_glb, export_format="GLB", use_selection=True, export_extras=True,
                          export_animations=False, export_materials="NONE", export_texcoords=False,
                          export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True)
print("EXPORTED", os.path.getsize(out_glb) // 1024, "KB")
