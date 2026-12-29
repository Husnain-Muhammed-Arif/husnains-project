"""Cut the skin of the abdomen, from the lower chest to the groin, out of the BodyParts3D 3.0 skin and divide it into areas.

blender --background --factory-startup --python scripts/export_abdomen_skin.py -- skin.stl models_folder out.glb

models_folder is public/models. The skin of the chest must be there: it ends at HIGH_Z, and this skin starts there. Its
lowest areas are copied into this file, marked "alone": the app shows them only when the chest is not open.
The areas are those of the nine regions of the abdomen (Moore 5, "Abdominal Cavity") that lie below the subcostal plane.
The skin ends along the inguinal ligaments, above the pubic bone and at the iliac crests. The genitals are not in this app.
The surface is not reshaped, and all borders are approximate. Afterwards run node scripts/drop_flat.mjs on the new file.
"""
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree

HIGH_Z = 1.0  # metres. LOW_Z in export_chest_skin.py. The subcostal plane is at about the same height
TUBERCLES_Z = 0.925  # the intertubercular plane, at the body of L5
MIDCLAVICULAR = 0.062  # to each side of the middle
CENTRE_Y = -0.095  # the middle of the body from front to back
SHARED = ("skin-lower-chest", "skin-chest-side", "skin-mid-back")
stl, models, out_glb = sys.argv[sys.argv.index("--") + 1:]

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath=f"{models}/chest/skin.glb")
above = []
for o in list(bpy.data.objects):
    if o.type == "MESH" and "alone" not in o and o["partId"] in SHARED:
        above.append(o)
    else:
        bpy.data.objects.remove(o)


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
tris = tris[(abs(mid[:, 0]) < 0.33) & (mid[:, 2] > 0.78) & (mid[:, 2] < 1.50)]
# The skin has an inner and an outer surface. The outer one reaches furthest out at the shoulder.
piece = pieces(tris, len(co))
high = co[tris].mean(axis=1)[:, 2] > 1.2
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


cut(bm.faces, (0, 0, HIGH_Z), (0, 0, 1), clear_outer=True)


def turn_of(c):
    return abs(np.degrees(np.arctan2(c.x, -(c.y - CENTRE_Y))))  # 0: front, 180: back


def end_z(c):
    """Where the skin ends: above the pubic bone, along the inguinal ligament, and along the iliac crest to the back."""
    front = float(np.interp(abs(c.x), [0.03, 0.05, 0.113], [0.852, 0.858, 0.905]))
    return float(np.interp(turn_of(c), [66, 100, 128, 180], [front, 0.946, 0.948, 0.930]))


# A smooth edge: the triangles across it are cut exactly there.
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z < 0.83], context="FACES")
over = {v: v.co.z - end_z(v.co) for v in bm.verts}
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
# The arms and hands hang free beside it.
left = set(bm.faces)
while left:
    group, stack = [], [left.pop()]
    while stack:
        f = stack.pop()
        group.append(f)
        for g in {g for e in f.edges for g in e.link_faces} & left:
            left.discard(g)
            stack.append(g)
    nearest = min(abs(v.co.x) for f in group for v in f.verts)
    print("PIECE", len(group), round(nearest, 3))
    if nearest > 0.09 or len(group) < 50:
        bmesh.ops.delete(bm, geom=group, context="FACES")
bmesh.ops.triangulate(bm, faces=bm.faces)


def area_at(c, n):
    if turn_of(c) > 118:
        return "skin-lower-back"
    if abs(c.x) < MIDCLAVICULAR and c.y < CENTRE_Y:
        return "skin-umbilical" if c.z > TUBERCLES_Z else "skin-pubic"
    return "skin-flank" if c.z > TUBERCLES_Z else "skin-groin"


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
for o in above:
    o["alone"] = "chest"
    o.name = f"alone:{o['partId']}"
    print("ABOVE", o["partId"], len(o.data.polygons))
for o in bpy.data.objects:
    o.select_set(o.type == "MESH")

bpy.ops.export_scene.gltf(filepath=out_glb, export_format="GLB", use_selection=True, export_extras=True,
                          export_animations=False, export_materials="NONE", export_texcoords=False,
                          export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True)
print("EXPORTED", os.path.getsize(out_glb) // 1024, "KB")
