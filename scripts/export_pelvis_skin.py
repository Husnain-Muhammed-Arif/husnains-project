"""Cut the skin of the pelvis, from the end of the abdomen to the top of the thighs, out of the BodyParts3D 3.0 skin.

blender --background --factory-startup --python scripts/export_pelvis_skin.py -- skin.stl models_folder out.glb

models_folder is public/models. The skin of the abdomen and back must be there: their areas are copied into this file, marked
"alone", so the app shows them only when the region they come from is not open. The new skin starts at exactly the edges where
those two end, with the same shading, so no seam shows. It ends at LOW_Z, where the legs must go on.
The model is genderless: the spot with the genitals is cut out, and a smooth plain piece closes the hole. That piece is drawn,
and Credits says so. The scan is smoothed within 14 mm of that piece. The rest of the surface is not reshaped,
and all borders are approximate.
Afterwards run node scripts/drop_flat.mjs on the new file.
"""
import os
import sys
import time

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.geometry import delaunay_2d_cdt
from mathutils.kdtree import KDTree

start = time.time()
log = print


def print(*words):
    log(*words, f"({time.time() - start:.0f} s)", flush=True)


LOW_Z = 0.66  # metres. The femurs, muscles and vessels end here too
CENTRE_Y = -0.095  # the same as in export_abdomen_skin.py
CLEFT_Z = 0.862  # the same as in export_back_skin.py
FOLD_Z = 0.735  # the gluteal fold
SHARED = {"abdomen": {"skin-umbilical": "abdomen", "skin-pubic": "abdomen", "skin-groin": "abdomen", "skin-flank": "abdomen,back", "skin-lower-back": "abdomen,back"},
          "back": {"skin-sacral": "back"}}
stl, models, out_glb = sys.argv[sys.argv.index("--") + 1:]

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath=f"{models}/pelvis/bones.glb")
hip = np.array([o.matrix_world @ v.co for o in bpy.data.objects if o.get("partId") == "hip-bones" for v in o.data.vertices])
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
shared = []
for region, names in SHARED.items():
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f"{models}/{region}/skin.glb")
    for o in [o for o in bpy.data.objects if o not in before]:
        if o.type != "MESH" or "alone" in o or o["partId"] not in names:
            bpy.data.objects.remove(o)
            continue
        shared.append((o, names[o["partId"]]))

bpy.ops.object.select_all(action="DESELECT")
bpy.ops.wm.stl_import(filepath=stl, forward_axis="Y", up_axis="Z")
source = bpy.context.selected_objects[0].data
co = np.zeros(len(source.vertices) * 3)
source.vertices.foreach_get("co", co)
co = co.reshape(-1, 3) * 0.001
source.calc_loop_triangles()
tris = np.zeros(len(source.loop_triangles) * 3, dtype=int)
source.loop_triangles.foreach_get("vertices", tris)
tris = tris.reshape(-1, 3)
bpy.data.objects.remove(bpy.context.selected_objects[0])
mid = co[tris].mean(axis=1)
tris = tris[(abs(mid[:, 0]) < 0.24) & (mid[:, 2] > LOW_Z - 0.03) & (mid[:, 2] < 1.02)]
used, tris = np.unique(tris, return_inverse=True)
bm = bmesh.new()
verts = [bm.verts.new(c) for c in co[used]]
for t in tris.reshape(-1, 3):
    bm.faces.new([verts[i] for i in t])
bm.normal_update()
print("SOURCE TRIS", len(bm.faces))
# Smooth shading of the whole skin, from before the cuts, so no seam shows.
smooth = bm.verts.layers.float_vector.new("smooth")
for v in bm.verts:
    v[smooth] = v.normal


def turn_of(c):
    return abs(np.degrees(np.arctan2(c.x, -(c.y - CENTRE_Y))))  # 0: front, 180: back


def trunk_end(c):
    """Where the skin of the abdomen ends. The same as end_z in export_abdomen_skin.py."""
    front = float(np.interp(abs(c.x), [0.03, 0.05, 0.113], [0.852, 0.858, 0.905]))
    return float(np.interp(turn_of(c), [66, 100, 128, 180], [front, 0.946, 0.948, 0.930]))


def trim(how):
    """Take away the skin where how(point) is negative, with a smooth edge: the triangles across it are cut exactly there."""
    over = {v: how(v.co) for v in bm.verts}
    new = []
    for e in [e for e in bm.edges if over[e.verts[0]] * over[e.verts[1]] < 0]:
        a, b = e.verts
        t = min(0.97, max(0.03, over[a] / (over[a] - over[b])))
        v = bmesh.utils.edge_split(e, a, t)[1]
        over[v] = 0
        v[smooth] = a[smooth].lerp(b[smooth], t).normalized()
        new.append(v)
    bmesh.ops.connect_verts(bm, verts=new, check_degenerate=True)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if min(over[v] for v in f.verts) < 0], context="FACES")


def groups():
    left = set(bm.faces)
    while left:
        group, stack = [], [left.pop()]
        while stack:
            f = stack.pop()
            group.append(f)
            for g in {g for e in f.edges for g in e.link_faces} & left:
                left.discard(g)
                stack.append(g)
        yield group


def plain(c):
    """Negative in the spot that is cut out: between the thighs, from the pubic bone to the middle of the perineum."""
    wide = float(np.interp(c.z, [0.70, 0.72, 0.74, 0.77, 0.81], [0.034, 0.037, 0.040, 0.045, 0.052]))
    sides = np.array([abs(c.x) - wide, c.y + 0.064, 0.711 - c.z, c.z - 0.818])
    soft = 0.004  # round corners
    return float(soft * np.log(np.exp(np.clip(sides / soft, -60, 60)).sum()))


trim(lambda c: trunk_end(c) - c.z)
trim(lambda c: 1 if c.y < -0.03 else float(np.interp(abs(c.x), [0, 0.006, 0.018, 0.058, 0.066, 0.07], [CLEFT_Z, CLEFT_Z + 0.002, CLEFT_Z + 0.013, 0.924, 0.944, 0.96])) - c.z)
trim(plain)
bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=(0, 0, LOW_Z), plane_no=(0, 0, 1), clear_inner=True)
# The outer surface reaches furthest back. The inner one, the arms and what hung in the hole go.
found = sorted(groups(), key=lambda g: -max(v.co.y for f in g for v in f.verts))
for i, group in enumerate(found):
    if len(group) > 200:
        box = [round(m(v.co[k] for f in group for v in f.verts), 3) for k in range(3) for m in (min, max)]
        print("PIECE", len(group), box)
keep = found[0]
bmesh.ops.delete(bm, geom=[f for g in found[1:] for f in g], context="FACES")
bmesh.ops.triangulate(bm, faces=bm.faces)


def loops():
    edges = {e for e in bm.edges if len(e.link_faces) == 1}
    while edges:
        e = edges.pop()
        first, v = e.verts
        ring = [first, v]
        while v is not first:
            e = next((e for e in v.link_edges if e in edges), None)
            if e is None:
                break
            edges.discard(e)
            v = e.other_vert(v)
            if v is not first:
                ring.append(v)
        yield ring


for ring in loops():
    print("EDGE", len(ring), [round(m(v.co[k] for v in ring), 3) for k in range(3) for m in (min, max)])
# One triangle is missing at the lower edge.
for ring in list(loops()):
    for i, v in enumerate(ring):
        if LOW_Z + 0.0002 < v.co.z < LOW_Z + 0.02:
            bm.faces.new([ring[i - 1], v, ring[(i + 1) % len(ring)]])
            print("FILLED", [round(x, 3) for x in v.co])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
hole = [r for r in loops() if all(abs(v.co.x) < 0.07 and v.co.y < -0.04 and 0.69 < v.co.z < 0.84 for v in r) and len(r) > 60]
assert len(hole) == 1, len(hole)
hole = hole[0]


def close(ring, step=0.005):
    """A plain piece in the hole. It starts in the direction of the skin around it, and bends as little as possible."""
    steps = [(b.co - a.co).length for a, b in zip(ring, ring[1:] + ring[:1])]
    around = np.cumsum([0] + steps[:-1]) / sum(steps) * 2 * np.pi
    radius = sum(steps) / 2 / np.pi
    flat = [Vector((radius * np.cos(a), radius * np.sin(a))) for a in around]
    grid = []
    for i, y in enumerate(np.arange(-radius, radius, step * 0.87)):
        for x in np.arange(-radius + (i % 2) * step / 2, radius, step):
            if np.hypot(x, y) < radius - step * 0.6:
                grid.append(Vector((x, y)))
    n = len(ring)
    out, _, faces, *_ = delaunay_2d_cdt(flat + grid, [(i, (i + 1) % n) for i in range(n)], [], 1, 1e-7)
    assert len(out) == n + len(grid), (len(out), n + len(grid))
    print("GRID", len(grid))
    inner = [bm.verts.new((0, 0, 0)) for _ in grid]
    points = ring + inner
    # Is the new surface turned the same way as the skin next to it?
    e = bm.edges.get((ring[0], ring[1]))
    order = [v for v in e.link_faces[0].verts]
    same = order[(order.index(ring[0]) + 1) % 3] is ring[1]
    made = []
    for f in faces:
        f = list(f)
        made.append(bm.faces.new([points[i] for i in (f[::-1] if same else f)]))
    # The skin within three triangles of the hole holds the direction.
    near = set(ring)
    for _ in range(3):
        near |= {e.other_vert(v) for v in near for e in v.link_edges} - set(inner)
    fixed = list(near)
    all_ = inner + fixed
    at = {v: i for i, v in enumerate(all_)}
    corners = np.array([[at[v] for v in f.verts] for f in {f for v in all_ for f in v.link_faces} if all(v in at for v in f.verts)])
    where = np.array([v.co for v in all_], dtype=float)
    m, count = len(inner), len(all_)

    print("POINTS", m, count)

    def solve(shape, twice):
        lap = np.zeros((count, count))
        size = np.zeros(count)
        for i in range(3):
            a, b, c = corners[:, i], corners[:, (i + 1) % 3], corners[:, (i + 2) % 3]
            u, w = shape[a] - shape[c], shape[b] - shape[c]
            cross = np.linalg.norm(np.cross(u, w), axis=1)
            cot = np.clip((u * w).sum(axis=1) / np.maximum(cross, 1e-12), 0.02, 20) / 2
            np.add.at(lap, (a, b), cot)
            np.add.at(lap, (b, a), cot)
            np.add.at(size, c, cross / 6)
            np.add.at(size, a, cross / 6)
            np.add.at(size, b, cross / 6)
        lap[np.arange(count), np.arange(count)] = -lap.sum(axis=1)
        k = lap[:m]
        if twice:  # row by row: each row has only a few numbers. The fast matrix functions of numpy hang inside Blender
            light = lap / np.maximum(size, 1e-12)[:, None]
            k = np.array([sum(lap[j, i] * light[j] for j in np.flatnonzero(lap[:, i])) for i in range(m)])
        right = -sum(k[:, m + j, None] * where[None, m + j] for j in range(count - m))
        table = np.hstack([k[:, :m], right])
        for i in range(m):  # the matrix is symmetric and positive or negative, so no rows have to change places
            table[i, i:] /= table[i, i]
            rows = np.flatnonzero(table[i + 1:, i]) + i + 1
            table[rows, i:] -= table[rows, i, None] * table[i, i:]
        new = where.copy()
        for i in range(m - 1, -1, -1):
            new[i] = table[i, m:] - (table[i, i + 1:m, None] * new[i + 1:m]).sum(axis=0)
        return new

    shape = where.copy()
    shape[:m, :2] = [tuple(g) for g in grid]  # first the flat round shape, then the real one
    flat_all = shape.copy()
    ringed = {v: f for v, f in zip(ring, flat)}
    for i, v in enumerate(fixed):
        p = ringed.get(v)
        if p is None:
            r = min(ring, key=lambda q: (q.co - v.co).length)
            p = ringed[r] * (1 + (r.co - v.co).length / radius)
        flat_all[m + i] = (p.x, p.y, 0)
    flat_all[:m, 2] = 0
    where = solve(flat_all, False)
    for _ in range(6):
        where = solve(where, True)
    for v, p in zip(inner, where[:m]):
        v.co = p
    return inner, made


# Always the same start and direction, so that every run gives the same piece.
first = max(range(len(hole)), key=lambda i: (round(-hole[i].co.y, 5), hole[i].co.x))
hole = hole[first:] + hole[:first]
if hole[len(hole) // 4].co.x < hole[-len(hole) // 4].co.x:
    hole = hole[:1] + hole[:0:-1]
inner, made = close(hole)
bm.normal_update()


def cover(depth, wide=0.02):
    """The plain piece keeps this much room over the bones, with a slow slope."""
    places = np.array([v.co for v in inner])
    ways = np.array([v.normal for v in inner])
    rim = np.array([v.co for v in hole])
    need = np.zeros(len(inner))
    for p in hip[(abs(hip[:, 0]) < 0.06) & (hip[:, 1] < -0.03) & (hip[:, 2] < 0.83)]:
        far = np.linalg.norm(places - p, axis=1)
        i = far.argmin()
        if far[i] < 0.02:
            need[i] = max(need[i], ((p - places[i]) * ways[i]).sum() + depth)
    push = np.zeros(len(inner))
    for i, p in enumerate(places):
        far = np.linalg.norm(places - p, axis=1)
        edge = min(1, np.linalg.norm(rim - p, axis=1).min() / 0.012)
        push[i] = (need * np.exp(-(far / wide) ** 2)).max() * edge * edge * (3 - 2 * edge)
    for v, n, d in zip(inner, ways, push):
        v.co += Vector(n * d)
    bm.normal_update()
    print("COVER", round(sum(v.co.y for v in inner) * 1000, 2), round(need.max() * 1000, 1), "mm at most,", round(push.max() * 1000, 1), "given")


cover(0.013, 0.03)
cover(0.013, 0.03)
cover(0.013, 0.03)
bmesh.ops.smooth_vert(bm, verts=inner, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
bm.normal_update()


def blend(reach=0.014, times=20, most=0.0015):
    """No crease where the plain piece meets the scan: the skin close to that edge is smoothed, less with the distance.
    Each round pulls the points together and pushes them back out, so the form stays. No point of the scan moves more than most."""
    rim = KDTree(len(hole))
    for i, v in enumerate(hole):
        rim.insert(v.co, i)
    rim.balance()
    open_ends = {v for e in bm.edges if e.is_boundary for v in e.verts}
    share = {}
    for v in bm.verts:
        far = rim.find(v.co)[2]
        if far < reach and v not in open_ends:
            t = 1 - far / reach
            share[v] = t * t * (3 - 2 * t)
    before = {v: v.co.copy() for v in share}
    made = set(inner)
    for pull in [0.5, -0.52] * times:
        new = {v: v.co.lerp(sum((e.other_vert(v).co for e in v.link_edges), Vector()) / len(v.link_edges), pull * t) for v, t in share.items()}
        for v, p in new.items():
            way = p - before[v]
            v.co = p if v in made or way.length < most else before[v] + way.normalized() * most
    bm.normal_update()
    scan = [(v.co - p).length * 1000 for v, p in before.items() if v not in made]
    print("BLENDED", len(share), "points. The scan moved", round(sum(scan) / len(scan), 2), "mm on average,", round(max(scan), 2), "at most")
    # The shading follows the new surface, and further away that of the scan.
    for v in inner:
        v[smooth] = v.normal
    for v, t in share.items():
        if v not in made:
            v[smooth] = v[smooth].normalized().lerp(v.normal, min(1, 2 * t)).normalized()
    for _ in range(4):
        new = {v: (v[smooth] + sum((e.other_vert(v)[smooth] for e in v.link_edges), Vector()) / len(v.link_edges) * t).normalized() for v, t in share.items()}
        for v, n in new.items():
            v[smooth] = n


blend()
print("DRAWN PIECE", len(made), "triangles", [round(m(v.co[k] for v in inner), 3) for k in range(3) for m in (min, max)])


def area_at(c, n):
    turn = turn_of(c)
    if abs(c.x) < 0.06 and c.y < -0.15 and c.z > 0.80 - 0.15 * abs(c.x):
        return "skin-pubic"
    # On the inner side of the thigh the skin looks to the other leg.
    inward = -n.x * np.sign(c.x)
    if abs(c.x) < 0.012 and 0.718 < c.z < 0.80 and c.y < -0.012:
        return "skin-perineum"
    if inward > 0.4 and abs(c.x) < 0.09 and c.z < 0.77 and c.y < -0.03:
        return "skin-medial-thigh"
    if abs(c.x) < 0.036 and c.y < -0.012 and 0.70 < c.z < 0.80 and (inward < 0.55 or c.z > 0.735):
        return "skin-perineum"
    if c.z > FOLD_Z - 0.25 * max(0, abs(c.x) - 0.09):
        if turn > 122 or (abs(c.x) < 0.09 and c.y > -0.05):
            return "skin-buttock"
        if turn > 62 and c.z > 0.76:
            return "skin-hip"
    if turn > 118:
        return "skin-posterior-thigh"
    return "skin-anterior-thigh"


def divide(reach):
    """Smooth borders: each triangle follows most of the skin around it, measured by surface."""
    bm.faces.ensure_lookup_table()
    centres = [f.calc_center_median() for f in bm.faces]
    sizes = [f.calc_area() for f in bm.faces]
    marks = [area_at(c, f.normal) for c, f in zip(centres, bm.faces)]
    ways = [f.normal.copy() for f in bm.faces]
    tree = KDTree(len(centres))
    for i, c in enumerate(centres):
        tree.insert(c, i)
    tree.balance()
    # Only near a border can the skin around a triangle change its area.
    number = {f: i for i, f in enumerate(bm.faces)}
    edge_of = [i for f, i in number.items() if any(marks[number[g]] != marks[i] for e in f.edges for g in e.link_faces)]
    borders = KDTree(len(edge_of))
    for i in edge_of:
        borders.insert(centres[i], i)
    borders.balance()
    new = []
    for i, c in enumerate(centres):
        if not edge_of or borders.find(c)[2] > reach:
            new.append(marks[i])
            continue
        votes = {}
        for _, j, d in tree.find_range(c, reach):
            if ways[i].dot(ways[j]) > 0:  # not the other leg
                votes[marks[j]] = votes.get(marks[j], 0) + sizes[j] * (1 - (d / reach) ** 2)
        new.append(max(sorted(votes), key=votes.get) if votes else marks[i])
    return new


# Finer triangles only along the borders. The new points lie on the old flat triangles, so the shape stays the same.
for _ in range(3):
    marks = dict(zip(bm.faces, divide(0.014)))
    border = {v for v in bm.verts if len({marks[f] for f in v.link_faces}) > 1}
    edges = [e for e in bm.edges if any(v in border for v in e.verts) and e.calc_length() > 0.0015]
    bmesh.ops.subdivide_edges(bm, edges=edges, cuts=1)
    bmesh.ops.triangulate(bm, faces=bm.faces)
# Triangles without any surface: a tap exactly on one would crash the app.
bmesh.ops.dissolve_degenerate(bm, dist=0.00002, edges=bm.edges)
bmesh.ops.triangulate(bm, faces=bm.faces)
area = divide(0.014)

bm.verts.index_update()
places = [v.co.copy() for v in bm.verts]
normals = [v[smooth].normalized() for v in bm.verts]
faces = [[v.index for v in f.verts] for f in bm.faces]
bm.free()

for name in sorted(set(area)):
    chosen = [f for f, a in zip(faces, area) if a == name]
    used = sorted({i for f in chosen for i in f})
    local = {old: new for new, old in enumerate(used)}
    me = bpy.data.meshes.new(name)
    me.from_pydata([places[i] for i in used], [], [[local[i] for i in f] for f in chosen])
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.normals_split_custom_set_from_vertices([normals[i] for i in used])
    # Not pale, and felt by nerves that Injury mode does not know here: see export_arm_skin.py.
    color = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    color.data.foreach_set("color", [0, 0, 0, 1] * len(used))
    me.color_attributes.active_color = color
    obj = bpy.data.objects.new(f"export:{name}", me)
    obj["partId"] = name
    bpy.context.collection.objects.link(obj)
    print("AREA", name, len(chosen), "triangles")
for o, others in shared:
    o["alone"] = others
    o.name = f"alone:{o['partId']}"
    print("SHARED", o["partId"], others, len(o.data.polygons))
for o in bpy.data.objects:
    o.select_set(o.type == "MESH")

bpy.ops.export_scene.gltf(filepath=out_glb, export_format="GLB", use_selection=True, export_extras=True,
                          export_animations=False, export_materials="NONE", export_texcoords=False,
                          export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True)
print("EXPORTED", os.path.getsize(out_glb) // 1024, "KB")
