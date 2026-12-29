"""Make the lymph nodes of the chest and armpit: one shape, put in every place that place_lymph_nodes.mjs found.

The shape is the outside of a real, scanned lymph node of the Human Reference Atlas (CC BY 4.0), with fewer triangles.
It is made smaller as a whole. Its long side follows the row of nodes, its flat side lies against what is beside it.
Writes scripts/drawn/<part>-<head>.stl (metres), which export_soft_parts.py uses ("made" in the parts list).

blender --background --factory-startup --python scripts/draw_lymph_nodes.py [-- abdomen|pelvis]
"""
import json
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

here = os.path.dirname(os.path.abspath(__file__))
sys.path.append(here)
from thin import thin  # noqa: E402

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(here, "..", "assets-src", "human-reference-atlas", "male-united-latest.glb"))
(source,) = [o for o in bpy.data.objects if o.name.startswith("Yao_capsule_of_lymph_node")]
bean = source.data.copy()
bean.transform(source.matrix_world)
bean, moved = thin(bean, 160)
print("THINNED node of 19 mm, moved", *moved, "mm (average, most)")
points = np.array([v.co[:] for v in bean.vertices])
points -= (points.max(0) + points.min(0)) / 2
axes = np.linalg.eigh(np.cov(points.T))[1][:, ::-1]  # long, middle, short
if np.linalg.det(axes) < 0:
    axes[:, 2] *= -1
points = points @ axes
points -= (points.max(0) + points.min(0)) / 2
points /= np.ptp(points[:, 0])
faces = [p.vertices[:] for p in bean.polygons]
print("SIZE of a node with length 1:", np.ptp(points, axis=0).round(2))

which = f"lymph-nodes-{sys.argv[-1]}.json" if sys.argv[-1] in ("abdomen", "pelvis") else "lymph-nodes.json"
with open(os.path.join(here, "drawn", which), encoding="utf-8") as f:
    groups = json.load(f)


def in_blender(v):  # the app has the height second and the front third
    return Vector((v[0], -v[2], v[1]))


for part, heads in groups.items():
    for head, nodes in heads.items():
        co, fa = [], []
        spots = [in_blender(n["at"]) for n in nodes]
        for i, node in enumerate(nodes):
            short = in_blender(node["flat"]).normalized()
            others = sorted((s for j, s in enumerate(spots) if j != i), key=lambda s: (s - spots[i]).length)
            along = (others[0] - spots[i]) if others else Vector((0, 0, 1))
            along -= short * along.dot(short)
            along = along.normalized() if along.length > 1 else short.orthogonal().normalized()
            turn = Matrix((along, short.cross(along), short)).transposed()
            first = len(co)
            co += [(spots[i] + turn @ Vector(p) * node["long"]) / 1000 for p in points]
            fa += [[first + v for v in f] for f in faces]
        mesh = bpy.data.meshes.new(f"{part}-{head}")
        mesh.from_pydata(co, [], fa)
        obj = bpy.data.objects.new(mesh.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.wm.stl_export(filepath=os.path.join(here, "drawn", mesh.name + ".stl"), export_selected_objects=True, forward_axis="Y", up_axis="Z")
        print("MADE", mesh.name, len(nodes))
