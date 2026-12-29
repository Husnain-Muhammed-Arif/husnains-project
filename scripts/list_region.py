"""List Z-Anatomy parts that reach into the left forearm or hand. Reads only.

blender --background --factory-startup --disable-autoexec Startup.blend \
    --python scripts/list_region.py -- output.json
"""
import json
import sys

import bpy
from mathutils import Vector

ELBOW_Z = 1.10  # metres, just above the elbow joint
MIN_X = 0.16  # the left arm only

depsgraph = bpy.context.evaluated_depsgraph_get()
rows = []
for obj in bpy.data.objects:
    if obj.type not in {"MESH", "CURVE"} or obj.name.endswith((".r", ".or", ".er")):
        continue
    points = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    low = [min(p[i] for p in points) for i in range(3)]
    high = [max(p[i] for p in points) for i in range(3)]
    if low[2] > ELBOW_Z or high[0] < MIN_X or high[2] - low[2] + high[0] - low[0] < 0.002:
        continue
    if low[0] < -0.02 or high[0] > 0.5:
        continue
    row = {
        "name": obj.name,
        "type": obj.type,
        "low": [round(v, 3) for v in low],
        "high": [round(v, 3) for v in high],
        "size": len(obj.data.vertices) if obj.type == "MESH" else len(obj.data.splines),
        "bevel": round(obj.data.bevel_depth, 5) if obj.type == "CURVE" else None,
        "modifiers": [m.type for m in obj.modifiers],
        "materials": [s.material.name for s in obj.material_slots if s.material],
        "collections": [c.name for c in obj.users_collection],
    }
    rows.append(row)
with open(sys.argv[sys.argv.index("--") + 1], "w", encoding="utf-8") as f:
    json.dump(rows, f, ensure_ascii=False)
print("LISTED", len(rows))
