"""Cut the skin of the chest and the back of it out of the BodyParts3D 3.0 skin and divide it into areas.

blender --background --factory-startup --python scripts/export_chest_skin.py -- skin.stl models_folder out.glb

models_folder is public/models: the skin of the shoulder region must be there (export_arm_skin.py, which explains more).
That region has the left side above CHEST_Z already. So this file holds the right side, with the same areas in the same
places, and all skin below CHEST_Z. The left side of the shoulder region is copied into it, marked "alone": the app
shows it only when the shoulder region is not open. The surface is not reshaped, and all borders are approximate.
Afterwards run node scripts/drop_flat.mjs on the new file.
"""
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree

CHEST_Z = 1.13  # metres. The skin of the shoulder region ends here on the chest, as in export_arm_skin.py
MIDDLE = 0.002  # and here, at the middle of the body
LOW_Z = 1.0  # below the lowest ribs. The skin of the abdomen must start here
NECK_PLANE = ((0, 0, 1.372 + 0.33 * 0.13), (0, -0.33, 1))  # the same as in export_arm_skin.py
SHARED = ("skin-shoulder", "skin-chest", "skin-armpit", "skin-shoulder-blade")
CENTRE_Y = -0.095  # the middle of the chest from front to back
stl, models, out_glb = sys.argv[sys.argv.index("--") + 1:]

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath=f"{models}/left-upper-arm/skin.glb")
left, spots = [], []
for o in list(bpy.data.objects):
    if o.type != "MESH" or "alone" in o:
        bpy.data.objects.remove(o)
        continue
    for p in o.data.polygons:
        spots.append((o.matrix_world @ p.center, o["partId"]))
    if o["partId"] in SHARED:
        left.append(o)
    else:
        bpy.data.objects.remove(o)
# Which area the skin of the left side has at a point.
area_of = KDTree(len(spots))
for i, (c, _) in enumerate(spots):
    area_of.insert(c, i)
area_of.balance()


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
tris = tris[(abs(mid[:, 0]) < 0.33) & (mid[:, 2] > LOW_Z - 0.04) & (mid[:, 2] < 1.50)]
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


cut(bm.faces, (0, 0, LOW_Z), (0, 0, 1), clear_inner=True)
cut(bm.faces, *NECK_PLANE, clear_outer=True)
cut(bm.faces, (0, 0, CHEST_Z), (0, 0, 1))
# The left side above CHEST_Z belongs to the shoulder region.
cut([f for f in bm.faces if f.calc_center_median().z > CHEST_Z], (MIDDLE, 0, 0), (1, 0, 0))
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z > CHEST_Z and f.calc_center_median().x > MIDDLE], context="FACES")
# Below CHEST_Z the arms hang free: only the chest goes on.
below = {f for f in bm.faces if f.calc_center_median().z < CHEST_Z}
seen = set()
for first in list(below):
    if first in seen:
        continue
    group, stack = [], [first]
    seen.add(first)
    while stack:
        f = stack.pop()
        group.append(f)
        for g in {g for e in f.edges for g in e.link_faces}:
            if g in below and g not in seen:
                seen.add(g)
                stack.append(g)
    nearest = min(abs(v.co.x) for f in group for v in f.verts)
    print("BELOW", len(group), round(nearest, 3))
    if nearest > 0.09:
        bmesh.ops.delete(bm, geom=group, context="FACES")
bmesh.ops.triangulate(bm, faces=bm.faces)


def on_arm(area, inward):
    """Half of the armpit is the inner side of the arm. Without an arm it would hang loose."""
    return area == "skin-armpit" and inward > 0.15


def area_at(c, n):
    if c.z > CHEST_Z:
        # The same as on the left. The arm itself is not in this region.
        area = spots[area_of.find(Vector((-c.x, c.y, c.z)))[1]][1]
        return "skin-arm-inner" if on_arm(area, n.x) else area
    turn = abs(np.degrees(np.arctan2(c.x, -(c.y - CENTRE_Y))))  # 0: front, 180: back
    return "skin-lower-chest" if turn < 52 else "skin-chest-side" if turn < 122 else "skin-mid-back"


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
            # CHEST_Z is a straight border, because the left side ends there.
            if (centres[j].z > CHEST_Z) == (c.z > CHEST_Z):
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
    if name.startswith("skin-arm-"):
        continue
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
for o in left:
    if o["partId"] == "skin-armpit":
        # The same on the left, smoothed in the same way.
        me = o.data
        polygons = list(me.polygons)
        tree = KDTree(len(polygons))
        for i, p in enumerate(polygons):
            tree.insert(o.matrix_world @ p.center, i)
        tree.balance()
        turn = o.matrix_world.to_3x3()
        arm = [1 if on_arm("skin-armpit", -(turn @ p.normal).x) else -1 for p in polygons]
        loose = {i for i, p in enumerate(polygons) if sum(arm[j] * polygons[j].area * (1 - (d / 0.014) ** 2) for _, j, d in tree.find_range(o.matrix_world @ p.center, 0.014)) > 0}
        # A new mesh, with the shading of the old one.
        shade = {l.vertex_index: me.corner_normals[l.index].vector.copy() for l in me.loops}
        kept = [list(p.vertices) for i, p in enumerate(polygons) if i not in loose]
        used = sorted({v for f in kept for v in f})
        local = {old: new for new, old in enumerate(used)}
        new = bpy.data.meshes.new("skin-armpit")
        new.from_pydata([me.vertices[v].co for v in used], [], [[local[v] for v in f] for f in kept])
        new.polygons.foreach_set("use_smooth", [True] * len(new.polygons))
        new.normals_split_custom_set_from_vertices([shade[v] for v in used])
        color = new.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
        color.data.foreach_set("color", [0, 0, 0, 1] * len(used))
        new.color_attributes.active_color = color
        o.data = new
    o["alone"] = "left-upper-arm"
    o.name = f"alone:{o['partId']}"
    print("LEFT SIDE", o["partId"], len(o.data.polygons))
for o in bpy.data.objects:
    o.select_set(o.type == "MESH")

bpy.ops.export_scene.gltf(filepath=out_glb, export_format="GLB", use_selection=True, export_extras=True,
                          export_animations=False, export_materials="NONE", export_texcoords=False,
                          export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True)
print("EXPORTED", os.path.getsize(out_glb) // 1024, "KB")
