"""Two skin nerves that have no shape in any of our models: the supraclavicular and the intercostobrachial nerves.
They are drawn as simple lines, where the books say they run: Moore pages 342 and 567, Gray's page 1043.
A point with True lies just under the skin, so it is moved to 3 mm below the nearest skin.
Writes scripts/drawn_nerves.json (metres), which export_soft_parts.py turns into thin tubes ("lines" in the parts list).

blender --background --factory-startup --python scripts/draw_skin_nerves.py -- <FMA7163.stl of BodyParts3D 3.0> <left bones .stl ...>
The bones (clavicle, humerus, ribs) tell which side of the skin is the inside, because the skin has two walls.
"""
import json
import os
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

MIDDLE = -1.8  # the x of the middle of the body, in mm
DEPTH = 3
# The left side, in mm: x to the left, y to the back, z up. The right side is the same, mirrored.
LINES = {
    "supraclavicular-nerves": [
        [(38, -88, 1412, 0), (40, -99, 1398, 0), (39, -113, 1384, 1), (35, -128, 1362, 1), (30, -142, 1341, 1), (25, -152, 1318, 1)],
        [(40, -99, 1398, 0), (47, -107, 1388, 1), (57, -118, 1369, 1), (65, -130, 1347, 1), (70, -140, 1322, 1), (72, -150, 1304, 1)],
        [(40, -99, 1398, 0), (52, -95, 1391, 1), (74, -92, 1380, 1), (100, -88, 1374, 1), (126, -82, 1370, 1), (148, -80, 1356, 1)],
    ],
    "intercostobrachial-nerves": [
        [(90, -88, 1328, 0), (99, -88, 1320, 0), (114, -82, 1307, 0), (132, -76, 1290, 0), (147, -69, 1268, 0), (157, -60, 1243, 1), (164, -50, 1216, 1), (166, -44, 1188, 1), (165, -40, 1160, 1)],
        [(147, -69, 1268, 0), (160, -46, 1248, 0), (172, -30, 1222, 1), (178, -24, 1194, 1)],
    ],
}

def shape(path):
    bpy.ops.wm.stl_import(filepath=path, forward_axis="Y", up_axis="Z")
    return bpy.context.selected_objects[0].data


SKIN, *BONES = sys.argv[sys.argv.index("--") + 1:]
skin = shape(SKIN)
tree = BVHTree.FromPolygons([v.co for v in skin.vertices], [p.vertices[:] for p in skin.polygons])
points = [v.co.copy() for path in BONES for v in shape(path).vertices]
points += [Vector((2 * MIDDLE - p.x, p.y, p.z)) for p in points]
bones = KDTree(len(points))
for i, p in enumerate(points):
    bones.insert(p, i)
bones.balance()


def place(x, y, z, under, side):
    p = Vector((x if side == 1 else 2 * MIDDLE - x, y, z))
    if under:
        spot, normal, _, far = tree.find_nearest(p)
        p = min((spot + normal * DEPTH, spot - normal * DEPTH), key=lambda q: bones.find(q)[2])
        print("MOVED", round(far, 1), "mm to the skin, now", round(bones.find(p)[2], 1), "mm from bone")
    return [round(v / 1000, 5) for v in p]


out = {}
for name, lines in LINES.items():
    out[name] = []
    for side in (1, -1):
        print(name, side)
        out[name] += [[place(*p, side) for p in line] for line in lines]
FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "drawn_nerves.json")
with open(FILE, encoding="utf-8") as f:
    out = json.load(f) | out  # the lines of other scripts, and the start of the medial pectoral nerve, stay
with open(FILE, "w", encoding="utf-8") as f:
    f.write("{\n" + ",\n".join(f"  {json.dumps(k)}: [\n" + ",\n".join("    " + json.dumps(line) for line in v) + "\n  ]" for k, v in out.items()) + "\n}\n")
