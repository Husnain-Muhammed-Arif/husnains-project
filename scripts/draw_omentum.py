"""The greater omentum, laid in front of our own bowel.

Its shape comes from Z-Anatomy, but there it goes through the loops of our bowel, which is that of BodyParts3D 3.0.
So every part of it moves straight forward until it lies in front of the bowel, evenly over the neighbouring spots.
Moore, chapter 5: it hangs from the greater curvature of the stomach like an apron, in front of the transverse colon
and the small intestine.
Writes scripts/drawn/greater-omentum.stl (metres).

blender --background --factory-startup <Startup.blend> --python scripts/draw_omentum.py
"""
import json
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

here = os.path.dirname(os.path.abspath(__file__))
STEP, SPACE = 0.002, 0.0009  # the net on which it moves, and the space it leaves
with open(os.path.join(here, "z_to_bones.json"), encoding="utf-8") as f:
    fit = json.load(f)
source = bpy.data.objects["Greater omentum"]
copy = bpy.data.objects.new("copy", source.data)
for m in source.modifiers:  # its smooth surface
    if m.type == "SUBSURF":
        copy.modifiers.new("smooth", "SUBSURF").levels = m.levels
    elif m.type == "SOLIDIFY":
        thick = copy.modifiers.new("thick", "SOLIDIFY")
        thick.thickness, thick.offset = m.thickness, m.offset
bpy.context.scene.collection.objects.link(copy)
bpy.context.view_layer.update()
mesh = bpy.data.meshes.new_from_object(copy.evaluated_get(bpy.context.evaluated_depsgraph_get()))
print("SOURCE", [(m.type, m.show_viewport) for m in source.modifiers], len(mesh.polygons))
mesh.transform(Matrix.Translation(Vector(fit["shift"])) @ Matrix.Scale(fit["scale"], 4) @ source.matrix_world)
sys.path.insert(0, here)
from thin import thin  # noqa: E402

mesh, moved = thin(mesh, 16000)
print("THINNED", *moved)


def tree(name):
    before = set(bpy.data.objects)
    path = os.path.join(here, "..", "assets-src", "bodyparts3d-3.0-whole", "abdomen", name + ".stl")
    bpy.ops.wm.stl_import(filepath=path, forward_axis="Y", up_axis="Z")
    (new,) = [o for o in bpy.data.objects if o not in before]
    m = new.data
    return BVHTree.FromPolygons([v.co / 1000 for v in m.vertices], [p.vertices[:] for p in m.polygons])


bowel = [tree(n) for n in ("FMA14543nsn", "FMA7208", "FMA7207", "FMA7202", "FMA76891", "FMA76892")]
p = np.array([v.co for v in mesh.vertices])
low, high = p.min(0), p.max(0)
nx, nz = int((high[0] - low[0]) / STEP) + 2, int((high[2] - low[2]) / STEP) + 2
back = np.full((nx, nz), -9.0)  # the back of the omentum
ix, iz = np.rint((p[:, 0] - low[0]) / STEP).astype(int), np.rint((p[:, 2] - low[2]) / STEP).astype(int)
np.maximum.at(back, (ix, iz), p[:, 1])
front = np.full((nx, nz), 9.0)
for i in range(nx):
    for k in range(nz):
        for t in bowel:
            hit = t.ray_cast(Vector((low[0] + i * STEP, -0.4, low[2] + k * STEP)), Vector((0, 1, 0)))[0]
            if hit:
                front[i, k] = min(front[i, k], hit.y)
# Below the stomach only: above it, the omentum belongs behind and beside the stomach.
need = np.where((back > -8) & (front < 8), np.maximum(0, back - front + SPACE), 0)


def around(a, r, f):
    out = a.copy()
    for di in range(-r, r + 1):
        for dk in range(-r, r + 1):
            if di * di + dk * dk <= r * r:
                out = f(out, np.roll(np.roll(a, di, 0), dk, 1))
    return out


push = around(np.minimum(need, 0.016), 5, np.maximum)
for _ in range(14):  # evenly
    push = sum(np.roll(push, s, a) for s in (-1, 0, 1) for a in (0, 1)) / 6
print("STILL BEHIND", int(((need - push > 0.0005) & (need < 0.016)).sum()), "of", int((need > 0).sum()), "spots, at most", round(float((np.minimum(need, 0.016) - push).max() * 1000), 1), "mm")
print("MOVED", round(float(push[back > -8].mean() * 1000), 2), "mm on average,", round(float(push[back > -8].max() * 1000), 2), "at most")
fx, fz = (p[:, 0] - low[0]) / STEP, (p[:, 2] - low[2]) / STEP
i, k = fx.astype(int), fz.astype(int)
a, b = fx - i, fz - k
p[:, 1] -= push[i, k] * (1 - a) * (1 - b) + push[i + 1, k] * a * (1 - b) + push[i, k + 1] * (1 - a) * b + push[i + 1, k + 1] * a * b
for v, q in zip(mesh.vertices, p):
    v.co = q
for o in list(bpy.context.scene.objects):
    o.select_set(False)
new = bpy.data.objects.new("greater-omentum", mesh)
bpy.context.scene.collection.objects.link(new)
new.select_set(True)
bpy.context.view_layer.objects.active = new
bpy.ops.wm.stl_export(filepath=os.path.join(here, "drawn", "greater-omentum.stl"), export_selected_objects=True, forward_axis="Y", up_axis="Z")
print("DRAWN", len(mesh.polygons), "faces")
