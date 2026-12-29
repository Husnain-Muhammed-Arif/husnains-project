"""The center lines of the pelvic vessels and nerves of Z-Anatomy, fitted to our bones, in mm: x left, y back, z up.
blender --background --factory-startup --disable-autoexec <Z-Anatomy Startup.blend> --python scripts/pelvis/lines_of_z.py
Writes assets-src/pelvis-z.json: {name: [[[x, y, z, half the thickness], ...], ...]}"""
import json
import os
import re

import bpy
from mathutils import Vector

here = os.path.dirname(os.path.abspath(__file__))
root = os.path.join(here, "..", "..")
with open(os.path.join(here, "..", "z_to_bones.json"), encoding="utf-8") as f:
    fit = json.load(f)
WANTED = re.compile(r"glute|obturator (artery|vein|nerve)|internal pudendal|pudendal nerve|rectal|anorectal|sacral (artery|veins)|iliac (artery|vein)|sciatic nerve|femoral cutaneous|coccyg|division of internal|nerve to|umbilical a|vesical (a|v)|circumflex femoral|femoral (artery|vein)|anal", re.I)
out = {}
for obj in bpy.data.objects:
    if obj.type != "CURVE" or not WANTED.search(obj.name) or not re.search(r"(\.l|[a-z])$", obj.name) or obj.name.endswith((".r", ".j", ".t", ".g")):
        continue
    lines = []
    for spline in obj.data.splines:
        if spline.type == "BEZIER":
            pts = spline.bezier_points
            line = []
            for a, b in zip(pts, pts[1:]):
                for i in range(6):
                    t = i / 6
                    p = a.co * (1 - t) ** 3 + a.handle_right * 3 * t * (1 - t) ** 2 + b.handle_left * 3 * t * t * (1 - t) + b.co * t**3
                    line.append((p, a.radius + (b.radius - a.radius) * t))
            line.append((pts[-1].co, pts[-1].radius))
        else:
            line = [(p.co.to_3d(), p.radius) for p in spline.points]
        size = obj.matrix_world.median_scale * fit["scale"] * 1000
        lines.append([[round(c * 1000, 2) for c in (obj.matrix_world @ p) * fit["scale"] + Vector(fit["shift"])] + [round(r * obj.data.bevel_depth * size, 2)] for p, r in line])
    out[obj.name] = lines
with open(os.path.join(root, "assets-src", "pelvis-z.json"), "w", encoding="utf-8") as f:
    json.dump(out, f)
for name, lines in sorted(out.items()):
    print("LINES", name, len(lines), lines[0][0], lines[0][-1])
