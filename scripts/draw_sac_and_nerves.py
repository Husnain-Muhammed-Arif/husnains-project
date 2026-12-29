"""The heart sac, and nerves and a duct of the chest that have no shape in any of our models. Drawn, not measured.

The heart sac is a smooth bag around our own heart. Where it ends: Moore pages 624 to 626, Gray's pages 209 to 211
(pages of our copies).
It holds the heart, the ascending aorta up to its arch, the pulmonary trunk up to where it divides and the lower half
of the superior vena cava. Its floor lies on the diaphragm.
The lines run where the books say, past the shapes of our own model:
- phrenic nerves: Moore 685, Gray's 250. In front of the lung roots, the right one beside the great
  veins, the right atrium and the inferior vena cava, the left one over the arch of the aorta and the left ventricle.
- recurrent laryngeal nerves: Moore 684 and 1632, Gray's 250. Around the right subclavian artery and the arch of the aorta.
- left vagus nerve from the arch of the aorta down: Moore 684. Over the left side of the arch, behind the lung root, then
  on the front of the food pipe. Z-Anatomy ends it at the lung root and has it on the wrong side of the arch.
- right vagus nerve from the lung root down: behind it, then on the back of the food pipe. Z-Anatomy has it go through the aorta.
- thoracic duct: Moore 691 and 1665, Gray's 257 and 258. Between aorta and azygos vein, to the left at T5, into the left venous angle.
Every line is then pushed out of the shapes it touches.
Writes scripts/drawn/pericardium.stl and adds the lines to scripts/drawn_nerves.json (metres).

blender --background --factory-startup --python scripts/draw_sac_and_nerves.py -- <chest folder of public/models>
"""
import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

here = os.path.dirname(os.path.abspath(__file__))
CHEST = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
for layer in ("organs", "arteries", "veins", "nerves", "muscles", "bones"):
    bpy.ops.import_scene.gltf(filepath=os.path.join(CHEST, layer + ".glb"))
bpy.context.view_layer.update()
SHAPES = {}
for o in bpy.data.objects:
    if o.type == "MESH" and not o.get("alone"):
        mesh = o.data.copy()
        mesh.transform(o.matrix_world)
        SHAPES[o["partId"]] = mesh
TREES = {}


def tree(name):
    if name not in TREES:
        m = SHAPES[name]
        TREES[name] = BVHTree.FromPolygons([v.co for v in m.vertices], [p.vertices[:] for p in m.polygons])
    return TREES[name]


def mm(*p):
    return Vector(p) / 1000


def show(p):
    return [round(x * 1000) for x in p]


# ---- the heart sac
def part_tree(name, low=-9, high=9):
    bm = bmesh.new()
    bm.from_mesh(SHAPES[name])
    for z, over in ((low, False), (high, True)):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1), clear_outer=over, clear_inner=not over)
    # Closes the cut, so the inside counts as inside.
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if len(e.link_faces) == 1], sides=0)
    m = bpy.data.meshes.new("piece")
    bm.to_mesh(m)
    return BVHTree.FromPolygons([v.co for v in m.vertices], [p.vertices[:] for p in m.polygons])


HEART = [("left-ventricle",), ("right-ventricle",), ("left-atrium",), ("right-atrium",), ("ascending-aorta",),
         ("pulmonary-trunk", 1.26, 1.29), ("superior-vena-cava", 1.27, 1.302), ("inferior-vena-cava", 1.2, 1.22),
         ("great-cardiac-vein",), ("anterior-interventricular-artery",), ("right-coronary-artery",), ("circumflex-artery",), ("coronary-sinus",)]
HEART = [part_tree(*row) for row in HEART]
# The bag is measured from the middle of the heart, outwards in every direction.
MIDDLE = mm(20, -122, 1232)


def ball(steps):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=steps, radius=1)
    o = bpy.context.object
    mesh = o.data
    bpy.data.objects.remove(o)
    return mesh, np.array([v.co.normalized()[:] for v in mesh.vertices])


def far_of(trees, way):
    """How far out the last of these shapes ends in this direction."""
    d = Vector(way)
    spots = [t.ray_cast(MIDDLE + d * 0.25, -d)[0] for t in trees]
    return max(((s - MIDDLE).length for s in spots if s and (s - MIDDLE).dot(d) > 0), default=0)


def first_of(trees, way):
    d = Vector(way)
    return min((s for t in trees if (s := t.ray_cast(MIDDLE, d)[3]) is not None), default=1)


bag, ways = ball(5)
_, dense = ball(6)
content = np.array([far_of(HEART, d) for d in dense])
between = ways @ dense.T
need = np.array([content[row > math.cos(math.radians(3))].max() for row in between]) + 0.0009
# Over the grooves: first as far as the highest spot nearby, then back.
near = ways @ ways.T > math.cos(math.radians(15))
high = np.array([need[row].max() for row in near])
r = np.array([high[row].min() for row in near])
lungs = np.array([first_of([tree("right-lung"), tree("left-lung"), tree("esophagus"), tree("thoracic-aorta"), tree("main-bronchi"), tree("thymus")], d) for d in ways]) - 0.0006
floor = tree("diaphragm")
ground = np.array([first_of([floor], d) for d in ways]) - 0.0006
# The floor of the sac has grown together with the middle of the diaphragm.
r = np.where((ways[:, 2] < -0.35) & (ground - r < 0.016), ground, r)
sides = [[] for _ in ways]
for e in bag.edges:
    a, b = e.vertices
    sides[a].append(b)
    sides[b].append(a)
for turn in range(24):
    r = np.array([0.5 * r[i] + 0.5 * r[s].mean() for i, s in enumerate(sides)])
    r = np.maximum(np.minimum(r, lungs), need)
    r = np.minimum(r, np.maximum(ground, need - 0.0008))
for v, d, far in zip(bag.vertices, ways, r):
    v.co = MIDDLE + Vector(d) * far
for p in bag.polygons:
    p.use_smooth = True
SHAPES["pericardium"] = bag
sac = bpy.data.objects.new("pericardium", bag)
bpy.context.scene.collection.objects.link(sac)
t = tree("pericardium")


def inside(t, p):
    hits = 0
    for d in (Vector((0.3, 0.5, 0.81)), Vector((-0.7, 0.2, 0.68)), Vector((0.1, -0.9, -0.42))):
        q, n = p.copy(), 0
        while (hit := t.ray_cast(q, d))[0]:
            n += 1
            q = hit[0] + d * 1e-6
        hits += n % 2
    return hits >= 2


for name in ("left-ventricle", "right-ventricle", "left-atrium", "right-atrium"):
    out = [t.find_nearest(v.co)[3] * 1000 for v in SHAPES[name].vertices if not inside(t, v.co)]
    print("SAC", name, "outside the sac:", len(out), "of", len(SHAPES[name].vertices), "furthest", round(max(out, default=0), 1), "mm")
own = [v.co for v in bag.vertices]
for name in ("left-lung", "right-lung", "diaphragm", "esophagus", "trachea", "main-bronchi", "thymus", "sternum-body", "thoracic-aorta"):
    deep = [tree(name).find_nearest(p)[3] * 1000 for p in own if inside(tree(name), p)]
    print("SAC points inside", name, len(deep), "of", len(own), "deepest", round(max(deep, default=0), 1), "mm")
    ours = [tree(name).find_nearest(v.co)[3] * 1000 for h in ("left-ventricle", "right-ventricle", "left-atrium", "right-atrium", "ascending-aorta", "pulmonary-trunk", "superior-vena-cava") for v in SHAPES[h].vertices if inside(tree(name), v.co)]
    print("   the heart itself is", round(max(ours, default=0), 1), "mm in it")
print("SAC", show([min(p[i] for p in own) for i in range(3)]), show([max(p[i] for p in own) for i in range(3)]), len(bag.polygons), "triangles")
bpy.ops.object.select_all(action="DESELECT")
sac.select_set(True)
bpy.ops.wm.stl_export(filepath=os.path.join(here, "drawn", "pericardium.stl"), export_selected_objects=True, forward_axis="Y", up_axis="Z")


# ---- the lines
def beside(names, y, z, side, gap):
    """The outermost spot of these shapes at this depth and height, seen from the right (-1) or the left (1)."""
    spots = [tree(n).ray_cast(mm(side * 130, y, z), Vector((-side, 0, 0)))[0] for n in names]
    x = max((s.x * side for s in spots if s), default=None)
    assert x is not None, (names, y, z)
    return Vector((x * side + side * gap / 1000, y / 1000, z / 1000))


SAC = ["pericardium"]
VEINS = ["brachiocephalic-veins", "superior-vena-cava", "pericardium"]
under = lambda x, y, gap=1.0: floor.ray_cast(mm(x, y, 950), Vector((0, 0, 1)))[0] - mm(0, 0, gap)
over = lambda x, y, gap=1.0: floor.ray_cast(mm(x, y, 1300), Vector((0, 0, -1)))[0] + mm(0, 0, gap)
right_in = over(-31, -116)
left_in = over(66, -142)


def groove(side, z):
    """Between windpipe and food pipe, on one side."""
    front = tree("esophagus").ray_cast(mm(2, -300, min(z, 1396)), Vector((0, 1, 0)))[0]
    return Vector((0.001 + side * 0.0095, front.y + 0.001, z / 1000))


def before_spine(x, z):
    spots = [tree(f"vertebra-t{i}").ray_cast(mm(x, -300, h), Vector((0, 1, 0)))[0] for i in range(1, 13) for h in (z - 8, z, z + 8)]
    return Vector((x / 1000, min(s.y for s in spots if s) - 0.0022, z / 1000))


def near_vagus(*p):
    return tree("vagus-nerves").find_nearest(mm(*p))[0]


# The right subclavian artery where the vagus nerve crosses it.
hook = [v.co for v in SHAPES["subclavian-arteries"].vertices if -0.026 < v.co.x < -0.018]
hook = sum(hook, Vector()) / len(hook)
VAGUS_CUT = 1345  # the real nerve is used above this height, see "keep" in chestParts.json
ends = [v.co for v in SHAPES["vagus-nerves"].vertices if abs(v.co.z * 1000 - VAGUS_CUT) < 2 and v.co.x > 0]
LEFT_VAGUS = [sum(ends, Vector()) / len(ends)] + [beside(["aortic-arch"], y, z, 1, 1.0) for y, z in ((-98, 1335), (-94, 1328), (-88, 1320), (-83, 1313))]
LEFT_VAGUS += [mm(32, -74, 1300), mm(33, -71, 1291), mm(26, -73, 1284), mm(17, -75, 1276), mm(11, -75, 1262), mm(9.5, -80, 1245), mm(9.5, -87, 1228), mm(9, -96, 1210), mm(8, -105, 1193), mm(9, -113, 1175), mm(11, -119, 1160)]
ends = [v.co for v in SHAPES["vagus-nerves"].vertices if abs(v.co.z * 1000 - 1310) < 2 and v.co.x < 0]
RIGHT_VAGUS = [sum(ends, Vector()) / len(ends), mm(-16, -86, 1300), mm(-15, -74, 1289), mm(-11, -68, 1275), mm(-5, -64.5, 1256), mm(0, -69, 1235), mm(3, -75, 1217), mm(5, -83, 1198), mm(6, -93, 1180), mm(8, -101, 1165)]
print("VAGUS joins at", show(LEFT_VAGUS[0]), "artery at", show(hook))
LINES = {
    "phrenic-nerves": [
        [mm(-47, -99, 1400), mm(-44, -106, 1378), mm(-37, -111, 1360)]
        + [beside(VEINS, y, z, -1, 1.2) for y, z in ((-116, 1345), (-117, 1330), (-117, 1315), (-117, 1300), (-117, 1285), (-117, 1270), (-117, 1255), (-117, 1240), (-117, 1225))]
        + [right_in, under(-33, -117)],
        [mm(47, -98, 1400), mm(42, -105, 1376), mm(34, -106, 1356)]
        + [beside(["aortic-arch", "pericardium", "pulmonary-trunk", "left-pulmonary-artery"], y, z, 1, 1.4) for y, z in ((-108, 1332), (-111, 1320), (-114, 1305), (-117, 1290))]
        + [beside(SAC, y, z, 1, 1.0) for y, z in ((-120, 1275), (-123, 1260), (-126, 1245), (-130, 1230), (-134, 1218), (-138, 1207))]
        + [left_in, under(68, -144)],
        # The branches under the diaphragm.
        *[[under(-33, -117), *[under(*p) for p in way]] for way in ([(-42, -130), (-52, -146), (-58, -160)], [(-46, -114), (-62, -110), (-78, -104)], [(-40, -104), (-50, -88), (-58, -74)])],
        *[[under(68, -144), *[under(*p) for p in way]] for way in ([(66, -154), (62, -164), (58, -172)], [(78, -138), (88, -128), (94, -116)], [(66, -130), (66, -112), (62, -94)])],
    ],
    "recurrent-laryngeal-nerves": [
        # Right: under the subclavian artery, then up between windpipe and food pipe.
        [near_vagus(-18, -100, 1370), hook + mm(3, -5.5, 1), hook + mm(3, -1, -6), hook + mm(5, 5, -2), groove(-1, 1366), groove(-1, 1382), groove(-1, 1400)],
        # Left: under the arch of the aorta.
        [LEFT_VAGUS[4], mm(24, -84, 1303), mm(16, -83, 1302), groove(1, 1312), groove(1, 1325), groove(1, 1345), groove(1, 1372), groove(1, 1400)],
    ],
    "vagus-nerves": [LEFT_VAGUS, RIGHT_VAGUS],
    "thoracic-duct": [
        [before_spine(-3, z) for z in range(1104, 1264, 16)]
        + [before_spine(2, 1276), before_spine(9, 1292), mm(13, -70, 1312), mm(14, -80, 1335), mm(15, -88, 1356), mm(22, -96, 1375), mm(33, -103, 1376), mm(38, -110, 1366), mm(33, -114, 1355)],
    ],
}
# What a line must stay out of, and how thick the line is (mm).
FIRM = [n for n, m in SHAPES.items() if n not in ("vagus-nerves", "pleura", "left-lung", "right-lung", "diaphragm") and not n.startswith(("intercostal", "left-pulmonary", "right-pulmonary", "segmental"))]
FIRM += ["left-pulmonary-artery", "right-pulmonary-artery", "left-pulmonary-veins", "right-pulmonary-veins"]
WIDE = {"phrenic-nerves": 0.8, "recurrent-laryngeal-nerves": 0.6, "vagus-nerves": 0.7, "thoracic-duct": 1.1}


def spread(line, step=0.004):
    out = [line[0]]
    for a, b in zip(line, line[1:]):
        n = max(1, round((b - a).length / step))
        out += [a.lerp(b, k / n) for k in range(1, n + 1)]
    return out


def freed(name, line, held):
    gap = (WIDE[name] + 0.25) / 1000
    around = [n for n in FIRM if n != name]
    for turn in range(60):
        for i in range(1, len(line) - 1):
            p = line[i] if i in held else line[i].lerp((line[i - 1] + line[i + 1]) / 2, 0.35)
            if turn % 2 or turn > 50:
                for n in ["left-lung", "right-lung", *around, *around]:
                    q, normal, _, far = tree(n).find_nearest(p, 0.012)
                    if q is None:
                        continue
                    if (p - q).dot(normal) < 0 and inside(tree(n), p):
                        p = q + normal * gap
                    elif far < gap:
                        p = q + (p - q).normalized() * gap
            line[i] = p
    return line


for n, m in SHAPES.items() if "LOOK" in os.environ else []:
    bpy.context.scene.collection.objects.link(bpy.data.objects.new("S|" + n, m))
out = {}
for name, lines in LINES.items():
    out[name] = []
    for k, line in enumerate(lines):
        if name == "phrenic-nerves" and k > 1:  # under the diaphragm: they follow it
            line = [line[0]] + [under(p.x * 1000, p.y * 1000) for p in spread(line)[1:]]
        else:
            line = freed(name, spread(line), {len(spread(line)) - 2} if name == "phrenic-nerves" else set())
            for _ in range(4):
                line = [line[0]] + [(a + b * 2 + c) / 4 for a, b, c in zip(line, line[1:], line[2:])] + [line[-1]]
        touching = {}
        for p in line[1:-1]:
            for n in FIRM + ["left-lung", "right-lung", "diaphragm"]:
                q, normal, _, far = tree(n).find_nearest(p, 0.02)
                if q is not None and n != name and inside(tree(n), p):
                    touching.setdefault(n, []).append(round(far * 1000, 1))
        print("LINE", name, k, "from", show(line[0]), "to", show(line[-1]), "inside:", {n: (len(f), max(f)) for n, f in touching.items()})
        if "LOOK" in os.environ:
            c = bpy.data.curves.new("l", "CURVE")
            c.dimensions, c.bevel_depth = "3D", WIDE[name] / 1000
            s = c.splines.new("POLY")
            s.points.add(len(line) - 1)
            for a, p in zip(s.points, line):
                a.co = (*p, 1)
            o = bpy.data.objects.new("c", c)
            bpy.context.scene.collection.objects.link(o)
            bpy.context.view_layer.update()
            bpy.context.scene.collection.objects.link(bpy.data.objects.new(f"L|{name}{k}", bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))))
        out[name].append([[round(x, 5) for x in p] for p in line])
bpy.ops.wm.save_as_mainfile(filepath=os.environ["LOOK"]) if "LOOK" in os.environ else None
path = os.path.join(here, "drawn_nerves.json")
with open(path, encoding="utf-8") as f:
    old = json.load(f)
old.update(out)
with open(path, "w", encoding="utf-8", newline="\n") as f:
    f.write("{\n" + ",\n".join(f"  {json.dumps(k)}: [\n" + ",\n".join("    " + json.dumps(line) for line in v) + "\n  ]" for k, v in old.items()) + "\n}\n")
