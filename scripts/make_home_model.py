"""One light shape per layer of the shoulder, chest, abdomen, back, pelvis and right arm, for the turning model on the home screen.
Every region that is not the left hand goes in here, so the loading screen does not wait for all of them.

blender --background --factory-startup --python scripts/make_home_model.py -- public/models [layer ...]

The file home/<layer>.bin: a line of JSON (padded with spaces to a multiple of 4), its length in the first 4 bytes, then for each region
points (3 x uint16, between low and high), directions (3 x int8), weight (uint8: tendon, palm side ..., or for organs
the place of the organ in "parts") and triangles (3 x uint16).
"""
import json
import struct
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils.kdtree import KDTree

FOLDER = Path(sys.argv[sys.argv.index("--") + 1])
HAND = "left-hand"  # shown with its own files
REGIONS = ["left-upper-arm", "chest", "abdomen", "back", "pelvis"]
# The right arm is the left one, turned over at the middle of the body, as in src/viewer/mirror.js.
TURNED = {"right-upper-arm": "left-upper-arm", "right-hand": HAND}
MIDDLE = -0.0007
ARMPIT = "skin-armpit"  # the chest has only its own half of it
# How many triangles each layer gets, without the right arm, which is made just as light. Ligaments are in none of the stages (src/home/stages.js).
# The coverings would hide the lungs, the heart and the intestines. The thoracic duct would be blue like a vein.
LEFT_OUT = ["spinal-dura", "pleura", "pericardium", "thoracic-duct", "greater-omentum", "lesser-omentum"]
LAYERS = {"bones": 40000, "muscles": 42000, "organs": 40000, "arteries": 30000, "veins": 26000, "nerves": 18000, "skin": 22000}


def points_of(mesh):
    co = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get("co", co)
    return co.reshape(-1, 3)


def load(region, layer):
    """The shapes of one layer that are in view when every region is open."""
    path = FOLDER / region / f"{layer}.glb"
    if not path.exists():
        return []
    bpy.ops.import_scene.gltf(filepath=str(path), merge_vertices=True)
    found = [o for o in bpy.context.selected_objects if o.type == "MESH"]
    # alone: a piece for when another region is closed. All regions are here, so it is left out.
    return [o for o in found if not o.get("alone") and o.get("partId") not in LEFT_OUT]


def shapes_of(name, layer):
    """The shapes of one region. For the right arm: only what the chest and back do not show already."""
    if name not in TURNED:
        return load(name, layer)
    trunk = [o["partId"] for r in REGIONS[1:] for o in load(r, layer)]
    return [o for o in load(TURNED[name], layer) if o["partId"] == ARMPIT or o["partId"] not in trunk]


def weights(mesh):
    """How much of each point has the second color, as paint() in models.js reads it."""
    out = np.zeros(len(mesh.vertices))
    if not mesh.color_attributes:
        return out
    paint = mesh.color_attributes[0]
    values = np.empty(len(paint.data) * 4)
    paint.data.foreach_get("color", values)
    values = values.reshape(-1, 4)[:, 0]
    if paint.domain == "POINT":
        return values
    corner = np.empty(len(mesh.loops), int)
    mesh.loops.foreach_get("vertex_index", corner)
    out[corner] = values
    return out


def light(layer, triangles):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    co, normal, weight, faces, region, parts = [], [], [], [], [], []
    start = 0
    for i, name in enumerate([*REGIONS, *TURNED]):
        for o in shapes_of(name, layer):
            mesh = o.data
            mesh.transform(o.matrix_world)
            mesh.calc_loop_triangles()
            place = points_of(mesh)
            if name in TURNED:
                place[:, 0] = 2 * MIDDLE - place[:, 0]
            co.append(place)
            n = np.zeros((len(mesh.vertices), 3))
            for loop, direction in zip(mesh.loops, mesh.corner_normals):
                n[loop.vertex_index] += direction.vector
            if name in TURNED:
                n[:, 0] *= -1
            normal.append(n)
            if layer == "organs":
                if o["partId"] not in parts:
                    parts.append(o["partId"])
                weight.append(np.full(len(mesh.vertices), parts.index(o["partId"]) / 255))
            else:
                weight.append(weights(mesh))
            tri = np.empty(len(mesh.loop_triangles) * 3, int)
            mesh.loop_triangles.foreach_get("vertices", tri)
            tri = tri.reshape(-1, 3)
            faces.append((tri[:, ::-1] if name in TURNED else tri) + start)  # turned over, the other side would be in front
            region.append(np.full(len(faces[-1]), i))
            start += len(mesh.vertices)
    co, normal, weight, faces, region = map(np.concatenate, (co, normal, weight, faces, region))

    mesh = bpy.data.meshes.new(layer)
    mesh.from_pydata(co.tolist(), [], faces.tolist())
    for name in [*REGIONS, *TURNED]:
        mesh.materials.append(bpy.data.materials.new(name))
    # The region of each triangle survives the thinning as its material.
    mesh.polygons.foreach_set("material_index", region.astype("int32"))
    obj = bpy.data.objects.new(layer, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if layer == "skin":  # the regions touch: make it one sheet, so no gaps come between them
        weld = obj.modifiers.new("weld", "WELD")
        weld.merge_threshold = 0.0002
    change = obj.modifiers.new("thin", "DECIMATE")
    change.ratio = min(1, triangles / np.count_nonzero(region < len(REGIONS)))
    less = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    less.calc_loop_triangles()

    # Direction and color of the nearest point of the full shape, so the light falls the same way.
    tree = KDTree(len(co))
    for i, p in enumerate(co):
        tree.insert(p, i)
    tree.balance()
    points = points_of(less)
    near = np.array([tree.find(p)[1] for p in points])
    moved = np.linalg.norm(points - co[near], axis=1) * 1000
    direction = normal[near] / np.maximum(np.linalg.norm(normal[near], axis=1, keepdims=True), 1e-9)
    # Blender has z up, the app has y up.
    turn = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], axis=1)
    points, direction = turn(points), turn(direction)

    tri = np.empty(len(less.loop_triangles) * 3, int)
    less.loop_triangles.foreach_get("vertices", tri)
    tri = tri.reshape(-1, 3)
    kind = np.empty(len(less.loop_triangles), int)
    less.loop_triangles.foreach_get("material_index", kind)
    head, body = {"low": points.min(0).tolist(), "high": points.max(0).tolist(), "parts": parts, "regions": []}, b""
    size = np.maximum(points.max(0) - points.min(0), 1e-9)
    for i, name in enumerate([*REGIONS, *TURNED]):
        own = tri[kind == i]
        if len(own) == 0:
            continue
        used, order = np.unique(own, return_inverse=True)
        assert len(used) < 65536
        lists = [
            np.round((points[used] - points.min(0)) / size * 65535).astype("<u2"),
            np.round(direction[used] * 127).astype("i1"),
            np.round(np.clip(weight[near][used], 0, 1) * 255).astype("u1"),
            order.reshape(-1).astype("<u2"),
        ]
        # Lists of two bytes must start at an even place.
        for p in lists:
            data = p.tobytes()
            body += data + b"\0" * (-len(data) % 4)
        head["regions"].append({"id": name, "points": len(used), "triangles": len(own)})
    text = json.dumps(head, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    out = FOLDER / "home" / f"{layer}.bin"
    out.parent.mkdir(exist_ok=True)
    out.write_bytes(struct.pack("<I", len(text)) + text + body)
    print("HOME", layer, "from", len(faces), "to", len(tri), "triangles, nearest old point", round(moved.mean(), 2), "mm,", out.stat().st_size // 1024, "KB")


# Also only some layers: the names after the folder.
only = sys.argv[sys.argv.index("--") + 2:]
for layer, triangles in LAYERS.items():
    if only and layer not in only:
        continue
    light(layer, triangles)
