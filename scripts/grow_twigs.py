"""Draws the small branches of the arteries, veins and nerves. They are in none of the free models.

THIS IS DRAWN, NOT MEASURED. It shows the general pattern: every branch starts on a real vessel or
nerve of the model, and ends on a muscle, bone or piece of skin that it supplies, by
src/data/relations.js. Branches go around the bones and stay under the skin.

How: points are scattered under the skin and on the muscles. From a vessel the branches grow
from point to point, always along the way that costs least: short steps, and not too far from the
vessel. Real blood vessels follow about the same rule. A branch is as thick as the branches after
it need (Murray's law). The same branches come out every time.
Deep veins are not grown: they run beside the branches of their artery.

node scripts/twig_supply.mjs supply.json <region>
blender --background --factory-startup --python scripts/grow_twigs.py -- supply.json <layer> <folder> [region] [walls]
layer: arteries (also makes the deep veins), nerves or veins (the veins under the skin).
walls: for a region without a skin of its own, a folder with BodyParts3D 3.0 files that branches may not
pass: the skin (FMA7163.stl) and the bones around it, such as the ribs. They are not shown in the app.
Then: node scripts/pack_twigs.mjs <folder> <region>
"""
import heapq
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

args = sys.argv[sys.argv.index("--") + 1:]
plan = json.load(open(args[0], encoding="utf-8"))
LAYER, folder = args[1], args[2]
REGION = args[3] if len(args) > 3 else "left-hand"
WALLS = args[4] if len(args) > 4 else None
# How much wider apart than in the hand. The muscles of the shoulder are much larger, and a phone has to draw it all.
WIDE = {"left-hand": 1, "left-upper-arm": 1.7, "chest": 2, "abdomen": 2, "back": 2, "pelvis": 2}[REGION]
FAR = {"left-hand": 0.12, "left-upper-arm": 0.35, "chest": 0.35, "abdomen": 0.35, "back": 0.35, "pelvis": 0.35}[REGION]  # metres: the longest way from a vessel
TRUNK = REGION in ("chest", "abdomen", "back", "pelvis")
TALL = REGION in ("abdomen", "back", "pelvis")  # its skin only comes apart in a taller piece
supply, beside = plan[LAYER], plan["beside"] if LAYER == "arteries" else {}
wanted = list(supply)
MODELS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "models", REGION)
MM = 0.001
GRID = 3.2 * WIDE * MM  # between points in the depth
KEEP_CLOSE = 0.35  # 0: shortest total length, 1: shortest way for every branch
MAIN = 25  # a branch with at least this many ends is a main branch
SET = {
    # web: between points on a muscle, a bone and under the skin. roots: between two places where branches leave.
    # enter: extra cost to reach a muscle, so few branches enter it and then spread over it.
    # thin: radius of the last twigs. deep: how far under the skin. down: how much it rather goes to the hand.
    "arteries": {"web": (1.6, 2.6, 1.9), "roots": 7, "enter": 5, "thin": 0.075, "deep": 0.9, "down": 0.35},
    "nerves": {"web": (4.4, 4.4, 4.0), "roots": 9, "enter": 14, "thin": 0.08, "deep": 0.7, "down": 0.5},
    "veins": {"web": (3.0, 3.0, 3.4), "roots": 9, "enter": 3, "thin": 0.095, "deep": 1.5, "down": 0.6},
}[LAYER]
if WIDE > 1:
    SET.update(web=[w * WIDE for w in SET["web"]], roots=SET["roots"] * WIDE, enter=SET["enter"] * WIDE, thin=SET["thin"] * 1.35)
if TRUNK:
    # Between points on a muscle, a bone, under the skin, on an organ and inside a lung. The chest wall is very large.
    web = {"arteries": (6, 6, 7.5, 2.6, 8), "nerves": (9, 9, 9, 5, 8), "veins": (6, 6, 7.5, 3, 8)}[LAYER]
    SET.update(web=web, roots=9, down=0.1)
if REGION == "abdomen":
    # The bowel is much larger than the heart. Its web is worked out from its size, below.
    web = {"arteries": (6, 6, 7.5, 3.4, 6), "nerves": (9, 9, 9, 7, 8), "veins": (6, 6, 7.5, 3, 6.5)}[LAYER]
    SET.update(web=web)
GAP = {"internal-intercostals": 8.5, "innermost-intercostals": 8.5}  # deep to the outer layer of the same kind
MAIN = MAIN if LAYER == "arteries" else 8
# In the lungs arteries and veins must not take the same places.
rng = np.random.default_rng(1 if not TRUNK else ("arteries", "veins", "nerves").index(LAYER) + 1)

bpy.ops.wm.read_factory_settings(use_empty=True)
mesh, tendon, kind = {}, {}, {}
NERVES = ["median-palmar-branch", "median-digital-branches", "superficial-radial-nerve", "ulnar-palmar-branch",
          "ulnar-dorsal-branch", "ulnar-superficial-branch", "lateral-antebrachial-cutaneous",
          "medial-antebrachial-cutaneous", "posterior-antebrachial-cutaneous"]  # as in export_skin.py


def channel(me, which):
    """One color channel of each point. It is stored as a number, not as a real color."""
    value = np.zeros(len(me.vertices))
    colors = me.color_attributes[0]
    if colors.domain == "POINT":
        for i, c in enumerate(colors.data):
            value[i] = c.color[which]
    else:
        for loop, c in zip(me.loops, colors.data):
            value[loop.vertex_index] = c.color[which]
    return value


LAYERS = ("bones", "muscles", "arteries", "veins", "nerves", "skin")[:5 if WALLS else 6]
if TRUNK:
    LAYERS += ("skin",) if REGION == "back" else ("organs", "skin")  # this skin only says which area is where
for layer in LAYERS:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, layer + ".glb"))
    for o in set(bpy.data.objects) - before:
        if o.type != "MESH":
            continue
        o.data.transform(o.matrix_world)
        o.data.calc_loop_triangles()
        part = o["partId"]
        shape = (np.array([v.co for v in o.data.vertices]), np.array([t.vertices for t in o.data.loop_triangles]))
        into = mesh.setdefault("feels" if TRUNK and layer == "skin" else layer, {})
        if layer == "muscles":
            tendon[part] = np.concatenate([tendon.get(part, []), channel(o.data, 0)])
        if part in into:  # the left and the right one
            p, t = into[part]
            shape = (np.concatenate([p, shape[0]]), np.concatenate([t, shape[1] + len(p)]))
        into[part] = shape
        if layer in ("bones", "muscles", "skin", "organs"):
            kind[part] = layer
        if layer == "skin" and LAYER == "nerves" and not TRUNK:
            code = np.rint(channel(o.data, 1) * 10).astype(int)
            for k, nerve in enumerate(NERVES):
                own = shape[1][(code[shape[1]] == k + 1).all(axis=1)]
                if len(own):
                    p, t = mesh.setdefault("feels", {}).get("feels:" + nerve, (np.zeros((0, 3)), np.zeros((0, 3), int)))
                    mesh["feels"]["feels:" + nerve] = (np.concatenate([p, shape[0]]), np.concatenate([t, own + len(p)]))
                    kind["feels:" + nerve] = "skin"



def wall(name, keep_outer=False):
    """A file of BodyParts3D, only the piece around the muscles of this region."""
    bpy.ops.wm.stl_import(filepath=os.path.join(WALLS, name), forward_axis="Y", up_axis="Z")
    o = bpy.context.selected_objects[0]
    n = len(o.data.vertices)
    p = np.zeros(n * 3)
    o.data.vertices.foreach_get("co", p)
    p = p.reshape(-1, 3) * MM
    o.data.calc_loop_triangles()
    t = np.zeros(len(o.data.loop_triangles) * 3, int)
    o.data.loop_triangles.foreach_get("vertices", t)
    t = t.reshape(-1, 3)
    bpy.data.objects.remove(o)
    all_points = np.concatenate([q for q, _ in mesh["muscles"].values()])
    lo, hi = all_points.min(0) - 0.04, all_points.max(0) + 0.04
    box = ((p[t] > lo) & (p[t] < hi)).all(axis=(1, 2))
    if keep_outer and TALL:  # its two sides only come apart in a taller piece, as in export_abdomen_skin.py
        middle = p[t].mean(axis=1)
        box = (abs(middle[:, 0]) < 0.33) & (middle[:, 2] > 0.78) & (middle[:, 2] < 1.7)
    t = t[box]
    if keep_outer:  # the skin has an inner and an outer side. The outer one reaches furthest out
        _, same = np.unique(np.round(p * 1e6).astype(np.int64), axis=0, return_inverse=True)
        same = same.reshape(-1)
        t2 = same[t]
        label = np.arange(same.max() + 1)
        while True:  # every triangle takes the lowest number of its corners
            least = label[t2].min(axis=1)
            new = label.copy()
            for k in range(3):
                np.minimum.at(new, t2[:, k], least)
            new = new[new]
            if (new == label).all():
                break
            label = new
        group = label[t2[:, 0]]
        names, counts = np.unique(group, return_counts=True)
        high = p[t][:, :, 0].max(axis=1) if not TALL else np.where(abs(p[t].mean(axis=1)[:, 2] - 1.3) < 0.1, p[t][:, :, 0].max(axis=1), 0)
        reach = {g: high[group == g].max() for g, c in zip(names, counts) if c > 2000}
        print("skin pieces", {int(g): (int((group == g).sum()), round(float(x), 3)) for g, x in reach.items()})
        t = t[group == max(reach, key=reach.get)]
        if TALL:
            t = t[((p[t] > lo) & (p[t] < hi)).all(axis=(1, 2))]
    used, t = np.unique(t, return_inverse=True)
    return p[used], t.reshape(-1, 3)


def arm_skin(points, tris):
    """Pieces of the skin of the upper arm, by the side of the humerus they lie on. The borders are approximate."""
    bone = mesh["bones"]["humerus"][0]
    top, low = bone[:, 2].max(), bone[:, 2].min()
    line = [bone[abs(bone[:, 2] - z) < 0.01].mean(0) for z in (low + 0.06, top - 0.06)]
    way = (line[1] - line[0]) / (line[1][2] - line[0][2])
    c = points[tris].mean(axis=1)
    off = c - (line[0] + (c[:, 2] - line[0][2])[:, None] * way)
    turn = np.degrees(np.arctan2(-off[:, 1], off[:, 0]))  # 0: outer side, 90: front, -90: back, 180: inner side
    out = np.cross(points[tris[:, 1]] - points[tris[:, 0]], points[tris[:, 2]] - points[tris[:, 0]])
    chest = (c[:, 0] < 0.163) & (out[:, 0] > 0.2 * np.linalg.norm(out, axis=1))  # the side of the chest, opposite the arm
    near = (np.hypot(off[:, 0], off[:, 1]) < 0.075) & ~chest
    middle = (top + low) / 2
    z, arm = c[:, 2], near & (c[:, 2] > 1.10) & (c[:, 2] < top - 0.04)
    outer, front, back, inner = (turn > -50) & (turn < 50), (turn >= 50) & (turn < 125), (turn <= -50) & (turn > -135), (turn >= 125) | (turn <= -135)
    return {
        "feels:superior-lateral-brachial-cutaneous": arm & outer & (z > middle),
        "feels:inferior-lateral-brachial-cutaneous": arm & outer & (z <= middle),
        "feels:posterior-brachial-cutaneous": arm & back,
        "feels:medial-brachial-cutaneous": arm & inner & (z < middle + 0.02),
        "feels:medial-antebrachial-cutaneous": arm & front,
        "arm-outer": arm & (outer | front),
        "arm-inner": arm & (inner | back),
    }


if WALLS:
    if REGION == "pelvis":  # its own skin, closed with the plain piece
        shapes = list(mesh["feels"].values())
        first = np.cumsum([0] + [len(p) for p, _ in shapes])
        skin = np.concatenate([p for p, _ in shapes]), np.concatenate([t + n for (_, t), n in zip(shapes, first)])
    else:
        skin = wall("FMA7163.stl", keep_outer=True)
    mesh["skin"] = {"skin": skin}
    kind["skin"] = "skin"
    mesh.setdefault("feels", {})
    for name, those in (arm_skin(*skin) if REGION == "left-upper-arm" else {}).items():
        print("SKIN", name, int(those.sum()))
        mesh["feels"][name] = (skin[0], skin[1][those])
        kind[name] = "skin"
    for name in sorted(os.listdir(WALLS)):
        if name != "FMA7163.stl" and not TRUNK:  # the trunk has its own bones
            mesh["bones"][name] = wall(name)


def tree_of(parts):
    points, tris, n = [], [], 0
    for p, t in parts:
        points.append(p)
        tris.append(t + n)
        n += len(p)
    return BVHTree.FromPolygons(np.concatenate(points).tolist(), np.concatenate(tris).tolist())


BONES, SKIN = tree_of(mesh["bones"].values()), tree_of(mesh["skin"].values())
SURFACE = {**mesh["bones"], **mesh["muscles"], **mesh["skin"], **mesh.get("feels", {}), **mesh.get("organs", {})}
TREE = {k: tree_of([v]) for k, v in [*mesh["muscles"].items(), *mesh.get("organs", {}).items()]}
HEART = ("right-atrium", "left-atrium", "right-ventricle", "left-ventricle")
# Organs with branches inside them. Others may not run through.
SOLID = {"chest": ("right-lung", "left-lung"), "abdomen": ("liver", "spleen", "kidneys")}.get(REGION, ())
if TRUNK:
    HEART_TREE = tree_of([mesh["organs"][k] for k in HEART]) if REGION == "chest" else None
    # In the back nothing grows into the vertebral canal.
    HOLLOW = ("urinary-bladder", "rectum", "anal-canal", "sigmoid-colon")  # nothing grows through them
    SOLID_TREE = tree_of([mesh["nerves"]["spinal-dura"]] if REGION == "back" else [mesh["organs"][k] for k in (HOLLOW if REGION == "pelvis" else SOLID) if k in mesh["organs"]])
    kind.update({f"inside:{k}": "inside" for k in SOLID})
CLOSE = tree_of([*mesh["muscles"].values(), *[mesh[LAYER][v] for v in wanted]]) if WALLS else None


def depth(tree, p, reach=0.4 if TRUNK else 0.05):
    """How deep p lies inside a closed shape. Below zero: outside."""
    c, n, _, d = tree.find_nearest(p, reach)
    return -1 if c is None else (d if (p - c).dot(n) < 0 else -d)


def scatter(points, tris, gap):
    """Points spread evenly over a surface, with the direction out of it."""
    a, b, c = (points[tris[:, i]] for i in range(3))
    normal = np.cross(b - a, c - a)
    area = np.linalg.norm(normal, axis=1) / 2
    n = int(area.sum() / gap**2 * 5)
    t = rng.choice(len(tris), n, p=area / area.sum())
    u, v = rng.random(n), rng.random(n)
    flip = u + v > 1
    u[flip], v[flip] = 1 - u[flip], 1 - v[flip]
    p = a[t] + u[:, None] * (b - a)[t] + v[:, None] * (c - a)[t]
    normals = normal[t] / (np.linalg.norm(normal[t], axis=1)[:, None] + 1e-12)
    taken, kept = {}, []
    for i, q in enumerate(p):  # not two points close together
        key = tuple((q // gap).astype(int))
        near = (taken.get((key[0] + x, key[1] + y, key[2] + z)) for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1))
        if key in taken or any(m is not None and np.linalg.norm(p[m] - q) < gap * 0.8 for m in near):
            continue
        taken[key] = i
        kept.append(i)
    return p[kept], normals[kept]


# All points a branch can go through. on: the part it lies on, None in the depth between the parts.
place, on = [], []


def settle(q, part, out=0.2):
    """Puts a point back on its muscle, organ or bone, or just under the skin."""
    if kind[part] == "inside":
        lung = TREE[part.replace("inside:", "")]
        c, n, _, d = lung.find_nearest(q)
        return q if (q - c).dot(n) < 0 and d > 1.5 * MM else c - n * 1.5 * MM
    if kind[part] == "skin":
        c, n, _, _ = SKIN.find_nearest(q)
        return c - n * SET["deep"] * MM
    c, n, _, _ = (TREE.get(part) or BONES).find_nearest(q)
    return c + n * out * MM


low = np.min([p.min(0) for p, _ in mesh["muscles"].values()], axis=0)
high = np.max([p.max(0) for p, _ in mesh["muscles"].values()], axis=0)
if not WALLS:
    low = np.minimum(low, np.min([p.min(0) for p, _ in mesh["skin"].values()], axis=0))
grid = np.stack(np.meshgrid(*[np.arange(low[i], high[i], GRID) for i in range(3)], indexing="ij"), -1).reshape(-1, 3)
for q in grid + rng.uniform(-0.45, 0.45, grid.shape) * GRID:
    q = Vector(q)
    # The trunk is empty: there the branches stay close to the muscles and vessels.
    if CLOSE and CLOSE.find_nearest(q, 8 * MM)[0] is None:
        continue
    if TRUNK and (depth(SOLID_TREE, q) > 0 or HEART_TREE and depth(HEART_TREE, q) > 0):
        continue
    if depth(SKIN, q) > 1.2 * MM and depth(BONES, q, 0.01) < -0.5 * MM:
        place.append(q)
        on.append(None)
print("in the depth", len(place))
for part in sorted({m for a in wanted for m in supply[a]}):
    k = kind[part]
    gap = max(SET["web"][("muscles", "bones", "skin", "organs", "inside").index(k)], GAP.get(part, 0)) * MM
    if k == "inside":
        lung = part.replace("inside:", "")
        lo, hi = SURFACE[lung][0].min(0), SURFACE[lung][0].max(0)
        cells = np.stack(np.meshgrid(*[np.arange(lo[i], hi[i], gap) for i in range(3)], indexing="ij"), -1).reshape(-1, 3)
        for q in cells + rng.uniform(-0.45, 0.45, cells.shape) * gap:
            if depth(TREE[lung], Vector(q)) > 2 * MM:
                place.append(Vector(q))
                on.append(part)
        continue
    if REGION == "abdomen" and k == "organs":
        size_of = sum(np.linalg.norm(np.cross(b - a, c - a)) / 2 for a, b, c in SURFACE[part][0][SURFACE[part][1]])
        gap = min(max(gap, math.sqrt(size_of / 3000)), 6.5 * MM)
        print("web on", part, round(gap / MM, 1), "mm,", round(size_of * 1e4), "cm2")
    points, normals = scatter(*SURFACE[part], gap)
    if k == "muscles":
        near = KDTree(len(tendon[part]))
        for i, q in enumerate(mesh["muscles"][part][0]):
            near.insert(q, i)
        near.balance()
    for q, n in zip(points, normals):
        if k == "muscles" and tendon[part][near.find(q)[1]] > 0.5:  # tendons have few vessels, so none are drawn there
            continue
        if k == "organs":  # only the outside, not the walls of the hollow inside
            around, n = HEART_TREE if part in HEART else TREE[part], Vector(n)
            if around.ray_cast(Vector(q) + n * 0.3 * MM, n, 0.05 if REGION == "chest" else 0.012)[0] is not None:
                continue
        q = settle(Vector(q), part, 0.25 if k in ("muscles", "organs") else 0.5)
        if depth(SKIN, q) > 0.4 * MM and depth(BONES, q, 0.01) < -0.3 * MM:
            place.append(q)
            on.append(part)
print("with the parts", len(place))
N = len(place)
# Small muscles are cheaper to enter, or the nerves beside them take all the room first.
# Under the skin many small branches come up, instead of one star.
enter = {p: (0.8 if kind[p] == "skin" else SET["enter"] * min(1, on.count(p) / 80)) * MM for p in set(on) if p}
kd = KDTree(N)
for i, q in enumerate(place):
    kd.insert(q, i)
kd.balance()


# The same per place, or a dense web on one muscle hides the next one.
near_by, members = {}, {}
for i, part in enumerate(on):
    members.setdefault("skin" if part and kind[part] == "skin" else part, []).append(i)
for key, those in members.items():
    near_by[key] = KDTree(len(those))
    for i in those:
        near_by[key].insert(place[i], i)
    near_by[key].balance()


def neighbours(i, p, vessel):
    here = on[i] if i < N else None
    if here:
        return near_by["skin" if kind[here] == "skin" else here].find_n(p, 12)
    keys = {"skin" if kind[m] == "skin" else m for m in supply[vessel]}
    return near_by[None].find_n(p, 9) + [hit for k in sorted(keys) if k in near_by for hit in near_by[k].find_n(p, 3)]


def free(a, b, vessel=None):
    d = b - a
    if TRUNK and not any(m.startswith("inside:") for m in supply.get(vessel, ["inside:"])):
        if SOLID_TREE.ray_cast(a, d.normalized(), d.length)[0] is not None:
            return False
    return BONES.ray_cast(a, d.normalized(), d.length)[0] is None


def near_points(points):
    near = KDTree(len(points))
    for i, q in enumerate(points):
        near.insert(q, i)
    near.balance()
    return near


def middle_of(points, near, q):
    """The middle of a tube beside q, and its radius there."""
    ring = np.array([points[j] for _, j, _ in near.find_range(q, (2.2 if WIDE == 1 else 3.4) * MM)])
    middle = ring.mean(0)
    return Vector(middle), float(np.median(np.linalg.norm(ring - middle, axis=1)))


def roots_of(vessel):
    """Places on the vessel, one after the other, on changing sides."""
    points = mesh[LAYER][vessel][0]
    near = near_points(points)
    picked = []
    for i in rng.permutation(len(points)):
        if all((points[i] - points[j]).dot(points[i] - points[j]) > (SET["roots"] * MM)**2 for j in picked):
            picked.append(i)
    return [middle_of(points, near, points[i]) for i in picked]


kept_for = {}  # points that only some vessels may use, so that no part goes without
ROOTS = {v: roots_of(v) for v in wanted}


def keep_room(part):
    """Keeps a way free from the nearest vessel that supplies this part."""
    mine = {v for v in wanted if part in supply[v]}
    if TALL:  # the wall is curved: look for the way through it, not straight through the belly
        for v in sorted(mine):
            way, heap = {}, []
            for n, (p, _) in enumerate(ROOTS[v]):
                heapq.heappush(heap, (0, -1 - n, None, p))
            while heap:
                far, i, before, p = heapq.heappop(heap)
                if i in way:
                    continue
                way[i] = before
                if i >= 0 and on[i] == part:
                    while i is not None and i >= 0:
                        for _, j, _ in kd.find_range(place[i], 3 * WIDE * MM):
                            if on[j] in (None, on[i]):
                                kept_for[j] = {v}
                        i = way[i]
                    return
                for q, j, d in near_by[None].find_n(p, 9) + near_by["skin" if kind[part] == "skin" else part].find_n(p, 3):
                    if j not in way and 0 < d <= 9 * WIDE * MM and far + d < FAR and free(p, q, v):
                        heapq.heappush(heap, (far + d, j, i, q))
        print("no way to", part)
        return
    spots = [i for i in range(N) if on[i] == part]
    ways = sorted(((p, place[i]) for v in mine for p, _ in ROOTS[v] for i in spots[::3]), key=lambda ab: (ab[0] - ab[1]).length)
    a, b = next((ab for ab in ways if free(*ab)), ways[0])
    for t in np.linspace(0, 1, 12):
        for _, j, _ in kd.find_range(a.lerp(b, t), 5 * WIDE * MM):
            if on[j] is None:
                kept_for[j] = mine


def grow():
    """Grows from all vessels at the same time. Returns the parent of each point, and its vessel."""
    pos = list(place)
    parent, owner = {}, {}
    heap = []
    noise = rng.uniform(0.8, 1.5, N)
    size = {}

    def reach(i, p, path, vessel):
        here = on[i] if i < N else None
        for q, j, d in neighbours(i, p, vessel):
            if j in owner or d > 9 * WIDE * MM or d == 0 or vessel not in kept_for.get(j, (vessel,)):
                continue
            there = on[j]
            if here:  # on a muscle or bone it stays there, under the skin it stays under the skin
                if there != here and not (there and kind[here] == kind[there] == "skin" and there in supply[vessel]):
                    continue
                step = d * noise[j] * (0.8 if kind[here] == "skin" else 0.45)
            elif there:
                if there not in supply[vessel]:
                    continue
                step = d * noise[j] + enter[there]
            else:
                step = d * noise[j]
            step *= 1 + SET["down"] * (q.z - p.z) / d  # rather towards the hand
            close = KEEP_CLOSE * (0.5 if there and kind[there] == "skin" else 1)
            if TRUNK and there and kind[there] == "skin":
                # Many come out between the ribs, instead of one that runs over the whole chest, and none cross the middle.
                if p.x * q.x < 0:
                    continue
                close = KEEP_CLOSE * 3
            heapq.heappush(heap, (step + close * path, path + d, i, j, vessel))

    for vessel in wanted:
        for p, r in ROOTS[vessel]:
            i = len(pos)
            pos.append(p)
            size[i], owner[i] = r, vessel
            reach(i, p, 0, vessel)
    while heap:
        _, path, i, j, vessel = heapq.heappop(heap)
        if j in owner or path > FAR or not free(pos[i], pos[j], vessel):
            continue
        owner[j], parent[j] = vessel, i
        reach(j, pos[j], path, vessel)
    return pos, parent, owner, size


needed = {m for a in wanted for m in supply[a]}
for _ in range(5):
    pos, parent, owner, size = grow()
    missing = needed - {on[j] for j in parent}
    # A vessel that lost all the room to its neighbours gets the room around it.
    alone = [v for v in wanted if not any(owner[j] == v and on[j] for j in parent)]
    if not missing and not alone:
        break
    for v in alone:
        print("room for", v)
        for p, _ in ROOTS[v]:
            for _, j, _ in kd.find_range(p, 16 * WIDE * MM):
                if on[j] is None or on[j] in supply[v]:
                    kept_for[j] = {v}
    print("again for", sorted(missing))
    for part in sorted(missing):
        enter[part] = 0
        keep_room(part)
# Only branches that end on a part stay.
children = {}
for j, i in parent.items():
    children.setdefault(i, []).append(j)
order, stack = [], list(size)
while stack:
    i = stack.pop()
    order.append(i)
    stack.extend(children.get(i, []))
ends = {}
for i in reversed(order):
    n = sum(ends[c] for c in children.get(i, []))
    ends[i] = n or (1 if i < N and on[i] else 0)
children = {i: [c for c in cs if ends[c]] for i, cs in children.items()}
order = [i for i in order if ends[i]]
reached = {on[i] for i in order if i < N and on[i]}
print("branches", len(order), "ends", sum(1 for i in order if not children.get(i)))
print("NOT REACHED", sorted(needed - reached), "WITHOUT BRANCHES", sorted(set(wanted) - {owner[i] for i in order if i < N}))

# Smooth, then back out of the bones and onto the part.
P = {i: np.array(pos[i]) for i in order}
heavy = {i: max(cs, key=ends.get) for i, cs in children.items() if cs}


def fine(q):
    return depth(SKIN, q) > 0 and depth(BONES, q, 0.01) < 0.05 * MM


def out_of_bone(q):
    c, n, _, d = BONES.find_nearest(q, 0.01)
    return c + n * 0.4 * MM if c and ((q - c).dot(n) < 0 or d < 0.4 * MM) else q


for _ in range(5):
    new, old = {}, dict(P)
    for i in order:
        if i in parent and i in heavy:
            new[i] = P[i] * 0.4 + (P[parent[i]] + P[heavy[i]]) * 0.3
    P.update(new)
    for i in new:
        q = out_of_bone(Vector(P[i]))
        if i < N and on[i]:
            q = out_of_bone(settle(q, on[i]))
        P[i] = np.array(q) if fine(q) else old[i]


def radius(i):
    return SET["thin"] * MM * ends[i] ** (1 / 2.6)


def line(points, steps):
    """A smooth line through the points."""
    p = [points[0] * 2 - points[1], *points, points[-1] * 2 - points[-2]]
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        for s in range(steps):
            t = s / steps
            yield i - 1 + t, 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3)
    yield len(points) - 1, points[-1]


def chains_of(keep=1):
    """The branches as rows of points, thick ones first. A main branch that becomes a fine one is cut there."""
    todo = [(i, c, size[i] * 0.7, owner[i]) for i in size for c in children.get(i, []) if ends[c] >= keep]
    while todo:
        i, c, limit, vessel = todo.pop()
        chain = [i, c]
        while chain[-1] in heavy and ends[heavy[chain[-1]]] >= keep:
            at = chain[-1]
            if (ends[at] >= MAIN) != (ends[heavy[at]] >= MAIN):
                break
            chain.append(heavy[at])
        for at in chain[1:]:
            todo += [(at, other, min(limit, radius(at)), vessel) for other in children.get(at, []) if other not in chain and ends[other] >= keep]
        yield chain, limit, vessel, "main" if ends[chain[1]] >= MAIN else "fine"


rows = []  # layer, vessel, level, points in metres, radius of each


def add(layer, chain, limit, vessel, level, where):
    points = [where[i] for i in chain]
    r = [min(limit, radius(i)) for i in chain]
    r[0] = r[1]
    curve, width = [], []
    for t, q in line(points, 2 if level == "main" or layer == LAYER != "arteries" else 1):
        k = min(int(t), len(r) - 2)
        i, j = chain[k], chain[k + 1]
        part = on[i] if i < N else None
        if part and kind[part] in ("muscles", "organs") and j < N and on[j] == part:  # half sunk in
            q = settle(Vector(q), part, 0.05 + 0.5 * radius(i) / MM)
        curve.append([round(float(x), 6) for x in q])
        width.append(round(float(r[k] + (r[k + 1] - r[k]) * (t - k)), 7))
    rows.append([layer, vessel, level, curve, width])


for chain, limit, vessel, level in chains_of():
    add(LAYER, chain, limit, vessel, level, P)

# Deep veins: beside the branches of the artery, without the last twigs.
V, lost = {}, 0
partner = {a: (mesh["veins"][v][0], near_points(mesh["veins"][v][0])) for a, v in beside.items()}
for chain, limit, artery, level in chains_of(keep=3) if beside else ():
    if artery not in beside:
        continue
    points, near = partner[artery]
    first = chain[0]
    if first not in V:
        if first in size:
            _, j, d = near.find(P[first])
            if d > 12 * WIDE * MM:
                lost += 1
                print("no vein near", artery, round(d / MM, 1), "mm") if lost < 4 else None
                continue
            V[first] = np.array(middle_of(points, near, points[j])[0])
        else:
            lost += 1
            continue
    side = None
    for k, i in enumerate(chain[1:], 1):
        ahead = P[chain[min(k + 1, len(chain) - 1)]] - P[chain[k - 1]]
        ahead /= np.linalg.norm(ahead) + 1e-12
        part = on[i] if i < N else None
        out = np.array(TREE[part].find_nearest(Vector(P[i]))[1]) if part and kind[part] in ("muscles", "organs") else None
        fresh = np.cross(out, ahead) if out is not None else side if side is not None else np.cross(ahead, [0.3, 1, 0.1])
        fresh = fresh - ahead * fresh.dot(ahead)
        side = fresh / (np.linalg.norm(fresh) + 1e-12)
        q = out_of_bone(Vector(P[i] + side * (2.3 * radius(i) + 0.12 * MM)))
        q = out_of_bone(settle(q, part)) if part else q
        V[i] = np.array(q) if fine(q) else P[i]
    add("veins", chain, limit, beside[artery], level, V)
print("deep veins that are too far from their artery:", lost)

# Checks
bad = sum(1 for i in order if depth(BONES, Vector(P[i]), 0.01) > 0.1 * MM)
bad_veins = sum(1 for q in V.values() if depth(BONES, Vector(q), 0.01) > 0.1 * MM)
out_of_skin = sum(1 for i in order if i < N and depth(SKIN, Vector(P[i])) < 0) + sum(1 for i, q in V.items() if i not in size and depth(SKIN, Vector(q)) < 0)
wrong = sum(1 for i in order if not children.get(i) and on[i] not in supply[owner[i]])
print(f"in a bone {bad} and {bad_veins}, outside the skin {out_of_skin}, ending at the wrong part {wrong}, of {len(order)} and {len(V)}")
os.makedirs(folder, exist_ok=True)
with open(os.path.join(folder, f"grown-{LAYER}.json"), "w", encoding="utf-8") as f:
    json.dump(rows, f, separators=(",", ":"))
count = {}
for layer, vessel, level, curve, _ in rows:
    count[layer, vessel, level] = count.get((layer, vessel, level), 0) + len(curve)
for key, n in sorted(count.items()):
    print(*key, n, "points")
print("DONE", len(rows), "branches", sum(count.values()), "points")
