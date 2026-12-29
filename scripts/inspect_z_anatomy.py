"""List every object in the Z-Anatomy Blender file. Reads only, changes nothing.

blender --background --factory-startup --disable-autoexec Startup.blend \
    --python scripts/inspect_z_anatomy.py -- output.json
"""
import json
import sys

import bpy

out_path = sys.argv[sys.argv.index("--") + 1]
rows = []
for obj in bpy.data.objects:
    row = {
        "name": obj.name,
        "type": obj.type,
        "data": obj.data.name if obj.data else None,
        "parent": obj.parent.name if obj.parent else None,
        "collections": [c.name for c in obj.users_collection],
        "modifiers": [m.type for m in obj.modifiers],
        "materials": [s.material.name for s in obj.material_slots if s.material],
        "location": [round(v, 4) for v in obj.matrix_world.translation],
        "mirrored": obj.matrix_world.determinant() < 0,
    }
    if obj.type == "MESH":
        row["verts"] = len(obj.data.vertices)
        row["faces"] = len(obj.data.polygons)
    rows.append(row)

with open(out_path, "w", encoding="utf-8") as f:
    json.dump(rows, f, ensure_ascii=False)
print("OBJECTS", len(rows))
