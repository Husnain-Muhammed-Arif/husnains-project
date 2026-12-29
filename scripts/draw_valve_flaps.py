"""The front flap of the mitral and of the tricuspid valve, which none of our models has.

Each is drawn in the gap of our own valve: it is fixed to the free piece of the ring between the other flaps,
hangs into the ventricle and is held by cords to the tips of the papillary muscles.
Sources: which muscle holds which flap: Moore pages 642, 644 and 647. Length of the front mitral flap: 27 mm, the
average of 378 men in PMC10257802. The tricuspid flap is as long as it must be to meet the other two.
Writes scripts/drawn/<name>.stl (metres), which export_soft_parts.py uses ("made" in the parts list).

blender --background --factory-startup --python scripts/draw_valve_flaps.py -- <chest folder of public/models> <FMA9352nsn.stl>
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

here = os.path.dirname(os.path.abspath(__file__))
CHEST, FRONT_MUSCLE = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(CHEST, "organs.glb"))
bpy.context.view_layer.update()
SHAPES = {}
for o in bpy.data.objects:
    if o.type == "MESH":
        mesh = o.data.copy()
        mesh.transform(o.matrix_world)
        SHAPES.setdefault(o.get("partId") or o.name.split(":")[-1], []).append(mesh)
bpy.ops.wm.stl_import(filepath=FRONT_MUSCLE, forward_axis="Y", up_axis="Z")
muscle = bpy.context.selected_objects[0].data
SHAPES["front-muscle"] = [muscle]
for v in muscle.vertices:
    v.co /= 1000


def joined(name):
    bm = bmesh.new()
    for m in SHAPES[name]:
        bm.from_mesh(m)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    return bm


def ring(name, middle):
    """The edge of an opening, in order, and which way the ventricle lies."""
    bm = joined(name)
    left = {e for e in bm.edges if len(e.link_faces) == 1}
    best = None
    while left:
        e = left.pop()
        line = list(e.verts)
        while found := [f for f in line[-1].link_edges if f in left]:
            left.discard(found[0])
            line.append(found[0].other_vert(line[-1]))
        points = [v.co.copy() for v in line[:-1]]
        c = sum(points, Vector()) / len(points)
        if len(points) > 20 and (best is None or (c - middle).length < (best[1] - middle).length):
            best = (points, c)
    points, c = best
    way = Vector()
    for i, p in enumerate(points):
        way += (p - c).cross(points[(i + 1) % len(points)] - c)
    way.normalize()
    inside = sum((v.co for v in bm.verts), Vector()) / len(bm.verts)
    return points, c, way if way.dot(inside - c) > 0 else -way


def nearest(points):
    tree = KDTree(len(points))
    for i, p in enumerate(points):
        tree.insert(p, i)
    tree.balance()
    return lambda p: tree.find(p)[2]


def on_muscle(p):
    """The nearest spot on a papillary muscle."""
    spots = [v.co for name in ("front-muscle", "papillary-muscle-left", "papillary-muscles-right") for m in SHAPES[name] for v in m.vertices]
    return min(spots, key=lambda q: (q - p).length).copy()


def smooth(line, count, rounds):
    """The same line with evenly spread points."""
    long = [0]
    for a, b in zip(line, line[1:]):
        long.append(long[-1] + (b - a).length)
    out = []
    for k in range(count):
        at = long[-1] * k / (count - 1)
        i = next(i for i in range(1, len(long)) if long[i] >= at - 1e-9)
        out.append(line[i - 1].lerp(line[i], (at - long[i - 1]) / max(long[i] - long[i - 1], 1e-9)))
    for _ in range(rounds):
        out = [out[0]] + [(out[i - 1] + out[i] * 2 + out[i + 1]) / 4 for i in range(1, count - 1)] + [out[-1]]
    return out


def flap(name, ventricle, middle, others, length, slope, tips, cords):
    points, c, way = ring(ventricle, Vector(middle) / 1000)
    far = nearest([v.co.copy() for o in others for m in SHAPES[o] for v in m.vertices])
    n = len(points)
    # The longest piece of the ring that no other flap holds.
    free = [far(p) > 0.0032 for p in points]
    start = max(range(n), key=lambda i: next((k for k in range(n) if not free[(i + k) % n]), n) if not free[i - 1] else -1)
    count = next(k for k in range(n) if not free[(start + k) % n])
    base = smooth([points[(start + k) % n] for k in range(-1, count + 1)], 41, 6)
    print(name, "free ring", round(sum((b - a).length for a, b in zip(base, base[1:])) * 1000, 1), "mm, ends", [round(far(p) * 1000, 1) for p in (base[0], base[-1])], "mm from the next flap")
    mean = c - sum(base, Vector()) / len(base)
    mean = (mean - way * mean.dot(way)).normalized()
    rows = 14
    grid = []
    for i, p in enumerate(base):
        s = i / 40
        inward = c - p
        inward = (inward - way * inward.dot(way)).normalized()
        inward = (inward * 0.45 + mean * 0.55).normalized()
        # A little deeper between the cords, as in the other flaps.
        size = length * (0.1 + 0.9 * math.sin(math.pi * s) ** 0.6)
        go = inward * math.cos(slope) + way * math.sin(slope)
        belly = (inward * math.sin(slope) - way * math.cos(slope))
        grid.append([p + go * size * t / rows + belly * size * 0.13 * math.sin(math.pi * t / rows) for t in range(rows + 1)])
    bm = bmesh.new()
    V = [[bm.verts.new(q) for q in column] for column in grid]
    for i in range(40):
        for t in range(rows):
            bm.faces.new((V[i][t], V[i + 1][t], V[i + 1][t + 1], V[i][t + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    thick = obj.modifiers.new("t", "SOLIDIFY")
    thick.thickness, thick.offset = 0.0013, 0
    parts = [bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))]
    # Every cord goes to the nearest free tip, in order along the edge, so none of them cross.
    along = base[-1] - base[0]
    tips = sorted((on_muscle(Vector(t) / 1000) for t in tips), key=lambda t: t.dot(along))
    for k in range(cords):
        s = 0.1 + 0.8 * k / (cords - 1)
        column = grid[round(s * 40)]
        a, b = column[-1], tips[min(len(tips) - 1, int(k * len(tips) / cords))]
        out = (column[-1] - column[-4]).normalized()
        reach = (b - a).length
        print("  cord", k, round(reach * 1000, 1), "mm")
        curve = bpy.data.curves.new("cord", "CURVE")
        curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.use_fill_caps = "3D", 0.001, 2, True
        line = curve.splines.new("BEZIER")
        line.bezier_points.add(1)
        first, last = line.bezier_points
        first.co, last.co = a - out * 0.002, b + (b - a).normalized() * 0.0012
        first.handle_right = first.co + out * reach * 0.35
        first.handle_left = first.co - out * 0.001
        last.handle_left = last.co - (b - a).normalized() * reach * 0.35
        last.handle_right = last.co + (b - a).normalized() * 0.001
        first.radius, last.radius = 0.75, 0.5
        line.resolution_u = 16
        cord = bpy.data.objects.new("cord", curve)
        bpy.context.scene.collection.objects.link(cord)
        bpy.context.view_layer.update()
        parts.append(bpy.data.meshes.new_from_object(cord.evaluated_get(bpy.context.evaluated_depsgraph_get())))
    bm = bmesh.new()
    for m in parts:
        bm.from_mesh(m)
    mesh = bpy.data.meshes.new(name + " whole")
    bm.to_mesh(mesh)
    obj.modifiers.clear()
    obj.data = mesh
    # One smooth skin around the flap and its cords.
    one = obj.modifiers.new("r", "REMESH")
    one.mode, one.voxel_size = "VOXEL", 0.00028
    soft = obj.modifiers.new("s", "SMOOTH")
    soft.factor, soft.iterations = 0.5, 5
    result = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    obj.modifiers.clear()
    obj.data = result
    few = obj.modifiers.new("d", "DECIMATE")
    few.ratio = min(1, 5000 / (2 * len(result.polygons)))
    bpy.context.view_layer.update()
    # Does it go through a wall, or through another flap?
    final = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    own = BVHTree.FromPolygons([v.co for v in final.vertices], [p.vertices[:] for p in final.polygons])
    for other in [ventricle, *others]:
        bm = joined(other)
        print("  crosses", other, len(own.overlap(BVHTree.FromBMesh(bm))), "pairs of triangles")
    obj.modifiers.clear()
    obj.data = final
    print("  triangles", len(final.polygons), "pieces of", name)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.ops.wm.stl_export(filepath=os.path.join(here, "drawn", name + ".stl"), export_selected_objects=True, forward_axis="Y", up_axis="Z")


flap("mitral-front", "left-ventricle", (22, -94, 1232), ["mitral-valve"], 0.027, math.radians(74),
     [(32.9, -124.7, 1219.0), (37.7, -130.3, 1230.8), (46.9, -106.2, 1225.5), (49.0, -114.4, 1215.3)], 12)
flap("tricuspid-front", "right-ventricle", (-11, -127, 1230), ["tricuspid-valve"], 0.024, math.radians(62),
     [(12.6, -153.7, 1211.3), (17.4, -153.0, 1215.8), (14.0, -141.0, 1236.0)], 12)
