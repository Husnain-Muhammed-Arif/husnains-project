"""Export muscles, ligaments, vessels and nerves from Z-Anatomy, one GLB per layer.

Parts with "o3d" in the list come from Open3DModel instead, mirrored from the right arm.
Parts with "bp" come from BodyParts3D 3.0, unpacked in assets-src. These are in the space of the bones already.
"bp4" comes from BodyParts3D 4.0, for what 3.0 does not have.
"made": shapes in scripts/drawn, made by draw_valve_flaps.py and draw_sac_and_nerves.py. Drawn, not measured.
"lines": how thick (radius in mm) the lines with this ID in drawn_nerves.json become. They are made by draw_skin_nerves.py
and draw_sac_and_nerves.py. Drawn, not measured.
"both": the same piece of the right side of the body belongs to the part too.
"cut": [low, high], in metres: only what is between these heights, for long parts of the spine.
"above", "below": [[y, z], [y, z]], in mm: only what is on that side of a plane from left to right through these two points. The sacrum
and the coccyx are one shape in the source, and this divides them at their joint. The cut is closed.
"cartilage": the app gives it the color of cartilage.
"zones": the name of a list in organ_zones.json: the borders between the parts of an organ that is one shape. The heads get them,
or with "only": n, the part is just the n-th of them. Only divided, never reshaped.
"nearest": shapes of Z-Anatomy, one for each head. A spot belongs to the head whose shape is nearest (the segments of the liver).
"shift": how far (mm) the shapes of BodyParts3D 4.0 move, because the organs of 4.0 lie elsewhere.
"tendonInside": [[height in metres, distance from the midline in mm], ...], from high to low. A flat muscle of the abdominal
wall is a tendon sheet (aponeurosis) medial to this line. The source does not mark it, so the line follows Moore, chapter 5.
The same for the broad tendon of the erector spinae above the sacrum (Moore, chapter 2, Table 2.5).
Only the color comes from it.
"swap": the vessels of the lungs. The app gives them the color of the blood in them: an artery there is blue, a vein red.
"alone": pieces that another region has as well. They become a shape of their own, which the app shows
only while that region is not open: {"region": its name, "z" or "bp": the pieces}. With more regions, "region" is "chest,abdomen",
and a part with different pieces in different regions has a list of these.
"tendonFrom": shapes of Z-Anatomy. Each spot of a shape of BodyParts3D, which marks no tendon, gets the color of the nearest spot there.

Parts are resized and shifted as a whole to fit the BodyParts3D bones. Vessels and
nerves of the forearm are cut off just above the elbow. Rows with "partOf" are the same
ones above that cut, for the region of the upper arm. No part is bent or reshaped. Each point
stores how much of it is tendon (red channel), so the app can color it. "heads" in the
list are the parts of a muscle, in the order of its pieces: each point also stores which
one it belongs to (green channel: 1, 2, 3 ... divided by 10).

"keep" says from which to which height (metres) a piece is used. Only its main tube is cut: a
side branch stays if it starts in what is left. "drawn" are short joints between two pieces, where
the models leave a gap: [piece, height, other piece, height]. A joint is a smooth tube from the
middle of one piece to the middle of the other. These joints are drawn, not measured.
"pick" uses only some loose shapes of a piece: {piece: [[x, y, z], low, high], ...}, the shape nearest to that point,
between those two heights (null: no limit).
"without" leaves out the thin loose shapes of a piece that lie wholly above a height: {piece: height}.

blender --background --factory-startup --disable-autoexec Startup.blend \
    --python scripts/export_soft_parts.py -- <output folder> [list in src/data]
"""
import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

CUT_Z = 1.10  # metres, in the space of the bones
ARGS = sys.argv[sys.argv.index("--") + 1:]
out_dir = ARGS[0]
LIST = ARGS[1] if len(ARGS) > 1 else "leftHandSoftParts.json"
NAME = os.path.basename(LIST)  # a short list of only what changed must have the same name, in another folder
here = os.path.dirname(os.path.abspath(__file__))
sys.path.append(here)
from open3dmodel import read_parts  # noqa: E402
from thin import thin  # noqa: E402
with open(os.path.join(here, "..", "src", "data", LIST), encoding="utf-8") as f:
    PARTS = [p for p in json.load(f) if {"z", "o3d", "bp", "bp4", "made", "lines", "paths", "alone"} & p.keys()]
if len(ARGS) > 2:  # only these layers
    PARTS = [p for p in PARTS if p["layer"] in ARGS[2].split(",")]
BP_FOLDERS = [os.path.join(here, "..", "assets-src", "bodyparts3d-3.0-whole", name) for name in ("chest", "abdomen", "back", "pelvis")]
BP4_FOLDER = os.path.join(here, "..", "assets-src", "bodyparts3d-partof", "unpacked", "partof_BP3D_4.0_obj_99")


def read_fit(name):
    with open(os.path.join(here, name), encoding="utf-8") as f:
        fit = json.load(f)
    return Matrix.Translation(Vector(fit["shift"])) @ Matrix.Scale(fit["scale"], 4)


FIT = read_fit("z_to_bones.json")
O3D_FIT = read_fit("o3d_to_bones.json")
ROWS = [row for p in PARTS for row in [p] + (p["alone"] if isinstance(p.get("alone"), list) else [p["alone"]] if "alone" in p else [])]
O3D_NAMES = {name for p in ROWS for name in p.get("o3d", []) + [n for d in p.get("drawn", []) for n in d[::2]]}
O3D_NAMES -= set(bpy.data.objects.keys())
O3D = {}
for limb in ("upper-limb", "lower-limb") if "Arm" in LIST or "Hand" in LIST else ("lower-limb", "upper-limb"):
    if O3D.keys() != O3D_NAMES:  # these files are large
        O3D.update(read_parts((O3D_NAMES - O3D.keys()).__contains__, limb))
assert O3D.keys() == O3D_NAMES, O3D_NAMES - O3D.keys()


def baked(name):
    obj = bpy.data.objects[name]
    matrix = obj.matrix_world.copy()
    copy = obj.copy()
    bpy.context.scene.collection.objects.link(copy)
    copy.hide_viewport = False
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(copy.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(copy)
    mesh.transform(FIT @ matrix)
    if matrix.determinant() < 0:
        mesh.flip_normals()
    return mesh


def mirrored(name):
    points, faces = O3D[name]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.transform(O3D_FIT)
    return mesh


def other_side(mesh):
    """The right side: turned round the middle of our bones, x -0.25 mm. For Open3DModel that is its real side."""
    mesh = mesh.copy()
    mesh.transform(Matrix.Translation((-0.0005, 0, 0)) @ Matrix.Scale(-1, 4, (1, 0, 0)))
    mesh.flip_normals()
    return mesh


def from_stl(name, folder=None, scale=0.001):
    """A shape of BodyParts3D 3.0, in millimetres. Points at the same place are joined."""
    folder = folder or next(f for f in BP_FOLDERS if os.path.exists(os.path.join(f, name + ".stl")))
    before = set(bpy.data.objects)
    bpy.ops.wm.stl_import(filepath=os.path.join(folder, name + ".stl"), forward_axis="Y", up_axis="Z")
    (new,) = [o for o in bpy.data.objects if o not in before]
    mesh = new.data.copy()
    bpy.data.objects.remove(new)
    mesh.transform(Matrix.Scale(scale, 4))
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def from_obj(name):
    """A shape of BodyParts3D 4.0, in millimetres and in the same place as 3.0."""
    points, faces = [], []
    with open(os.path.join(BP4_FOLDER, name + ".obj"), encoding="utf-8", errors="replace") as f:
        for line in f:
            if line.startswith("v "):
                points.append([float(x) / 1000 for x in line.split()[1:4]])
            elif line.startswith("f "):
                faces.append([int(p.split("/")[0]) - 1 for p in line.split()[1:]])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    return mesh


def main_tube(bm):
    """The points of the largest separate shape."""
    return max(islands(bm), key=len)


def kept(name, limits):
    """The piece between two heights, cut straight across the tube."""
    mesh = whole(name)
    low, high = limits
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    tube = set(main_tube(bm))
    for shape in islands(bm):
        top = max(v.co.z for v in shape)
        if shape[0] not in tube and not (low or 0) <= top <= (high or 9):
            bmesh.ops.delete(bm, geom=shape, context="VERTS")
    for z, over in ((low, False), (high, True)):
        if z is None:
            continue
        own = [v for v in bm.verts if v in tube]
        geom = own + list({e for v in own for e in v.link_edges}) + list({f for v in own for f in v.link_faces})
        middle, _, way = section(name, z)
        cut = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=middle, plane_no=-way, clear_outer=over, clear_inner=not over)
        tube = {v for v in tube if v.is_valid} | {v for v in cut["geom_cut"] if isinstance(v, bmesh.types.BMVert)}
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def picked(name, wanted):
    """Only some loose shapes of a piece, each between two heights."""
    mesh = whole(name)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    shapes = islands(bm)
    use = [(min(shapes, key=lambda s: min((v.co - Vector(p)).length for v in s)), low, high) for p, low, high in wanted]
    for shape in shapes:
        limits = next(((low, high) for s, low, high in use if s is shape), None)
        if limits is None:
            bmesh.ops.delete(bm, geom=shape, context="VERTS")
            continue
        for z, over in ((limits[0], False), (limits[1], True)):
            if z is None:
                continue
            own = [v for v in shape if v.is_valid]
            geom = own + list({e for v in own for e in v.link_edges}) + list({f for v in own for f in v.link_faces})
            bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, z), plane_no=(0, 0, 1), clear_outer=over, clear_inner=not over)
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def without(name, height):
    """A piece without the loose shapes that lie wholly above a height. Its largest shape always stays."""
    mesh = whole(name)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    shapes = sorted(islands(bm), key=len)
    for shape in shapes[:-1]:
        if min(v.co.z for v in shape) > height:
            bmesh.ops.delete(bm, geom=shape, context="VERTS")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def section(name, z):
    """The middle of a piece at one height, how thick it is there, and where it runs to, downward."""
    bm = bmesh.new()
    bm.from_mesh(whole(name))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    tube = set(main_tube(bm))
    edges = [e for e in bm.edges if e.verts[0] in tube]

    def ring(h):
        points = []
        for e in edges:
            a, b = (v.co for v in e.verts)
            if (a.z - h) * (b.z - h) < 0:
                points.append(a.lerp(b, (h - a.z) / (b.z - a.z)))
        assert points, (name, h)
        return points, sum(points, Vector()) / len(points)

    points, middle = ring(z)
    way = (ring(z - 0.0008)[1] - ring(z + 0.0008)[1]).normalized()
    away = sorted((p - middle - way * (p - middle).dot(way)).length for p in points)
    bm.free()
    return middle, away[len(away) // 2], way


def joint(a, z_a, b, z_b):
    """A drawn tube between two pieces."""
    (p, r, u), (q, s, w) = section(a, z_a), section(b, z_b)
    reach = (q - p).length
    branch = s < r * 0.6
    if branch:
        u = (q - p).normalized()
    print("DRAWN from", a, "to", b, round(reach * 1000, 1), "mm")
    steps, sides = max(6, round(reach / 0.0008)), 12
    # A little into both pieces, so that no slit shows.
    line = [p - u * r * 0.5]
    for i in range(steps + 1):
        t = i / steps
        line.append(p * (2 * t**3 - 3 * t**2 + 1) + u * reach * (t**3 - 2 * t**2 + t) + q * (3 * t**2 - 2 * t**3) + w * reach * (t**3 - t**2))
    line.append(q + w * s * 0.5)
    points, faces = [], []
    side = u.orthogonal().normalized()
    for i, c in enumerate(line):
        way = (line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]).normalized()
        side = (side - way * side.dot(way)).normalized()
        up = way.cross(side)
        t = min(1, max(0, (i - 1) / steps))
        # From a thick piece to a thin one: a branch, as thin as the thin one.
        width = s if branch else r + (s - r) * t
        points += [c + (side * math.cos(k * math.tau / sides) + up * math.sin(k * math.tau / sides)) * width for k in range(sides)]
    for i in range(len(line) - 1):
        for k in range(sides):
            m, n = i * sides + k, i * sides + (k + 1) % sides
            faces.append((m, n, n + sides, m + sides))
    faces += [tuple(range(sides))[::-1], tuple(range((len(line) - 1) * sides, len(line) * sides))]
    mesh = bpy.data.meshes.new("joint")
    mesh.from_pydata(points, [], faces)
    return mesh


def tube(line, radius=None):
    """A thin tube along a smooth line through the given points. Without a radius, each point has its own as a fourth number."""
    curve = bpy.data.curves.new("line", "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.resolution_u, curve.use_fill_caps = "3D", radius or 1, 1, 8 if radius else 2, True
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(line) - 1)
    for point, place in zip(spline.bezier_points, line):
        point.co = place[:3]
        point.radius = 1 if radius else place[3]
        point.handle_left_type = point.handle_right_type = "AUTO"
    obj = bpy.data.objects.new("line", curve)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(obj)
    return mesh


def whole(name):
    return baked(name) if name in bpy.data.objects else mirrored(name)


def light_tube(line):
    """The same as tube(), but with few triangles and made at once: for the hundreds of thin lines of the back."""
    points = [Vector(p[:3]) for p in line]
    if len(points) > 2:  # more points between two, on a smooth curve: one, or three beside a sharp corner
        more = []
        for i in range(len(points) - 1):
            a, b, c, d = points[max(i - 1, 0)], points[i], points[i + 1], points[min(i + 2, len(points) - 1)]
            turn = max((b - a).angle(c - b, 0), (c - b).angle(d - c, 0))
            if turn > 0.35:
                # Shorter tangents at a corner, or the curve swings past it.
                near = lambda p, q, r: (r - p).normalized() * min((q - p).length, (r - q).length)
                m, n = near(a, b, c) if i else c - b, near(b, c, d) if i < len(points) - 2 else c - b
                steps = [0.25, 0.5, 0.75]
                more.append((b, line[i][3]))
                for t in steps:
                    p = b * (2 * t**3 - 3 * t**2 + 1) + m * (t**3 - 2 * t**2 + t) + c * (3 * t**2 - 2 * t**3) + n * (t**3 - t**2)
                    more.append((p, line[i][3] + (line[i + 1][3] - line[i][3]) * t))
            else:
                more += [(b, line[i][3]), ((b + c) * 0.5625 - (a + d) * 0.0625, (line[i][3] + line[i + 1][3]) / 2)]
        points, radius = [p for p, _ in more] + [points[-1]], [r for _, r in more] + [line[-1][3]]
    else:
        radius = [p[3] for p in line]
    thick = max(radius)
    sides = 4 if thick < 0.0004 else 5 if thick < 0.0007 else 7
    verts, faces = [], []
    side = (points[1] - points[0]).orthogonal().normalized()
    for i, (c, r) in enumerate(zip(points, radius)):
        way = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized()
        side = (side - way * side.dot(way)).normalized()
        up = way.cross(side)
        verts += [c + (side * math.cos(k * math.tau / sides) + up * math.sin(k * math.tau / sides)) * r for k in range(sides)]
    for i in range(len(points) - 1):
        faces += [(i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k) for k in range(sides)]
    faces += [tuple(range(sides))[::-1], tuple(range((len(points) - 1) * sides, len(points) * sides))]
    mesh = bpy.data.meshes.new("line")
    mesh.from_pydata(verts, [], faces)
    return mesh


with open(os.path.join(here, "drawn_back.json"), encoding="utf-8") as f:
    LIGHT = json.load(f).keys()


def drawn_lines(part):
    """The lines drawn along our own organs and bones. "2:name" is a line of the second of the heads."""
    files = ["drawn_abdomen.json", "drawn_back.json", "drawn_pelvis.json"]
    # A nerve or vessel can have lines in two regions. The own region comes first.
    region = part.get("region", "").split(",")[0] or os.path.basename(LIST).replace("Parts.json", "")
    files.sort(key=lambda name: name != f"drawn_{region}.json")
    for file in files:
        with open(os.path.join(here, file), encoding="utf-8") as f:
            lines = json.load(f).get(part["id"])
        if lines:
            return lines
    raise KeyError(part["id"])


def pieces_of(part):
    names = part.get("z", [])
    if part.get("both"):
        names = names + [n[:-2] + ".r" for n in names if n.endswith(".l")]
    for name in part.get("bp", []):
        yield from_stl(name)
    for name in part.get("bp4", []):
        mesh = from_obj(name)
        mesh.transform(Matrix.Translation(Vector(part.get("shift", (0, 0, 0))) / 1000))
        yield mesh
    for name in part.get("made", []):
        mesh = from_stl(name, os.path.join(here, "drawn"), 1)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(mesh)
        bm.free()
        yield mesh
    if part.get("lines"):
        with open(os.path.join(here, "drawn_nerves.json"), encoding="utf-8") as f:
            lines = json.load(f)[part["id"]]
        thick = part["lines"] if isinstance(part["lines"], list) else [part["lines"]] * len(lines)
        yield from (tube(line, t / 1000) for line, t in zip(lines, thick, strict=True))
    if part.get("paths"):  # drawn along our own organs by draw_abdomen_vessels.mjs
        lines = drawn_lines(part)
        yield from (light_tube(line) if ":" in key or part["id"] in LIGHT else tube(line) for key, line in lines.items() if part["paths"] is True or key in part["paths"])
    for name in names + part.get("o3d", []):
        if name in part.get("pick", {}):
            mesh = picked(name, part["pick"][name])
        elif name in part.get("without", {}):
            mesh = without(name, part["without"][name])
        else:
            mesh = kept(name, part["keep"][name]) if name in part.get("keep", {}) else whole(name)
        yield mesh
        if part.get("both") and name in part.get("o3d", []):
            yield other_side(mesh)
    for ends in part.get("drawn", []):
        yield joint(*ends)


def stored(number):
    """The file turns the color of a point from screen values into light values. This undoes it beforehand."""
    return 1.055 * (number / 10) ** (1 / 2.4) - 0.055


def islands(bm):
    """The number of the separate shape each point belongs to, counted from the thumb side."""
    found = []
    seen = set()
    for start in bm.verts:
        if start in seen:
            continue
        seen.add(start)
        shape = [start]
        for v in shape:  # grows while it is read
            for e in v.link_edges:
                other = e.other_vert(v)
                if other not in seen:
                    seen.add(other)
                    shape.append(other)
        found.append(shape)
    # In a left arm the thumb is at the higher x.
    found.sort(key=lambda shape: -sum(v.co.x for v in shape) / len(shape))
    return found


def number_faces(mesh, zone_of):
    """Stores for each face which head it belongs to."""
    colors = mesh.color_attributes[0].data
    for p in mesh.polygons:
        n = zone_of(p.center)
        for i in p.loop_indices:
            w = colors[i].color_srgb[0]
            colors[i].color_srgb = (w, stored(n), w, 1)


def in_zones(mesh, zones, only=None):
    """Divides an organ at the borders between its parts. Faces across a border are cut there."""
    seeds = [(Vector(p) / 1000, i) for i, zone in enumerate(zones) for p in zone]
    near = lambda c: min(seeds, key=lambda s: (s[0] - c).length_squared)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    borders = {}
    for f in bm.faces:
        found = {id(s): s for s in (near(v.co) for v in f.verts)}
        ends = list(found.values())
        for a in range(len(ends)):
            for b in range(a):
                if ends[a][1] != ends[b][1]:
                    key = tuple(sorted((seeds.index(ends[a]), seeds.index(ends[b]))))
                    borders.setdefault(key, []).append(f)
    for (a, b), faces in borders.items():
        faces = [f for f in faces if f.is_valid]
        geom = faces + list({e for f in faces for e in f.edges}) + list({v for f in faces for v in f.verts})
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(seeds[a][0] + seeds[b][0]) / 2, plane_no=(seeds[b][0] - seeds[a][0]).normalized())
    if only:
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if near(f.calc_center_median())[1] != only - 1], context="FACES")
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    if not only:
        number_faces(mesh, lambda c: near(c)[1] + 1)


def by_nearest(mesh, names):
    trees = []
    for name in names:
        shape = whole(name)
        trees.append(BVHTree.FromPolygons([v.co for v in shape.vertices], [p.vertices[:] for p in shape.polygons]))
    far = lambda c, i: trees[i].find_nearest(c)[3]
    near = lambda c: min(range(len(trees)), key=lambda i: far(c, i))
    # Faces across a border are cut where both are equally near, so the border is smooth.
    bm = bmesh.new()
    bm.from_mesh(mesh)
    own = {v: near(v.co) for v in bm.verts}
    new = []
    for e in [e for e in bm.edges if own[e.verts[0]] != own[e.verts[1]]]:
        a, b = e.verts
        i, k = own[a], own[b]
        at_a, at_b = far(a.co, i) - far(a.co, k), far(b.co, i) - far(b.co, k)
        new.append(bmesh.utils.edge_split(e, a, min(0.95, max(0.05, at_a / (at_a - at_b))) if at_a != at_b else 0.5)[1])
    bmesh.ops.connect_verts(bm, verts=new, check_degenerate=True)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    number_faces(mesh, lambda c: near(c) + 1)


def tendon_of(names, both):
    """How much of the nearest spot of these shapes is tendon."""
    points, faces, is_tendon = [], [], []
    for name in names + ([n[:-2] + ".r" for n in names if n.endswith(".l")] if both else []):
        mesh = whole(name)
        marked = [bool(m) and "Tendon" in m.name for m in mesh.materials]
        start = len(points)
        points += [v.co.copy() for v in mesh.vertices]
        for p in mesh.polygons:
            faces.append([start + i for i in p.vertices])
            is_tendon.append(p.material_index < len(marked) and marked[p.material_index])
    tree = BVHTree.FromPolygons(points, faces)
    return lambda c: float(is_tendon[tree.find_nearest(c)[2]])


def sheet_line(line, z):
    """How far from the midline the tendon sheet reaches at this height, in metres."""
    if z >= line[0][0]:
        return line[0][1] / 1000
    for (high, a), (low, b) in zip(line, line[1:]):
        if z >= low:
            return (b + (a - b) * (z - low) / (high - low)) / 1000
    return line[-1][1] / 1000


def build(part):
    heads = part.get("heads", [])
    pieces = 0
    if "paths" in part and len(heads) > 1 and "of" not in part:
        part = {**part, "of": [int(key.split(":")[0]) for key in drawn_lines(part)]}
    bm = bmesh.new()
    tendon = bm.loops.layers.color.new("tendon")
    near_tendon = tendon_of(part["tendonFrom"], part.get("both")) if "tendonFrom" in part else None
    for mesh in pieces_of(part):
        is_tendon = [bool(m) and "Tendon" in m.name for m in mesh.materials]
        piece = bmesh.new()
        piece.from_mesh(mesh)
        # Some closed shapes are inside out in the source and would look wrong. Only the direction changes.
        if all(e.is_contiguous for e in piece.edges) and piece.calc_volume(signed=True) < 0:
            bmesh.ops.reverse_faces(piece, faces=piece.faces[:])
            print("TURNED", part["id"], mesh.name)
        head = {}
        if len(heads) > 1 and not {"of", "zones", "nearest"} & part.keys() and [len(part.get(k, [])) for k in ("z", "bp", "bp4", "made")] in ([1, 0, 0, 0], [0, 1, 0, 0]):
            shapes = islands(piece)
            assert len(shapes) == len(heads), part["id"]
            head = {v.index: i + 1 for i, shape in enumerate(shapes) for v in shape}
            print("HEADS", part["id"], [round(sum(v.co.x for v in s) / len(s), 4) for s in shapes])
        # "of": the number of the head that each piece belongs to, when two pieces make one head.
        own = part["of"][pieces] if "of" in part else pieces % max(len(heads), 1) + 1
        pieces += 1
        weights = {}
        for v in piece.verts:
            faces = v.link_faces
            total = sum(f.calc_area() for f in faces) or 1
            weights[v.index] = sum(
                f.calc_area() for f in faces
                if f.material_index < len(is_tendon) and is_tendon[f.material_index]
            ) / total
        if near_tendon:
            weights = {v.index: near_tendon(v.co) for v in piece.verts}
        if "tendonInside" in part:  # fades over a centimetre
            weights = {v.index: max(weights[v.index] if near_tendon else 0, min(1, max(0, 0.5 + (sheet_line(part["tendonInside"], v.co.z) - abs(v.co.x)) / 0.01))) for v in piece.verts}
        if part.get("cartilage") or part.get("swap"):  # its own color in the app
            weights = dict.fromkeys(weights, 1)
        verts = [bm.verts.new(v.co) for v in piece.verts]
        for f in piece.faces:
            try:
                face = bm.faces.new([verts[v.index] for v in f.verts])
            except ValueError:
                continue  # the same face twice
            for loop, old in zip(face.loops, f.verts):
                w = weights[old.index]
                loop[tendon] = (w, stored(head.get(old.index, own)) if heads else w, w, 1)
        piece.free()
    # With both sides of the body, every head comes twice.
    assert not heads or "zones" in part or pieces == 1 or pieces == len(part.get("of", [])) or pieces % len(heads) == 0, part["id"]
    if "bend" in part:  # eases the end of a vessel over to the piece it goes on in: from this height to that, by this much (mm)
        low, high, x, y = part["bend"]
        for v in bm.verts:
            v.co += Vector((x, y, 0)) / 1000 * min(1, max(0, (v.co.z - low) / (high - low)))
    for z, over in zip(part.get("cut", []), (False, True)):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
                               plane_co=(0, 0, z), plane_no=(0, 0, 1), clear_outer=over, clear_inner=not over)
    for side in {"above", "below"} & part.keys():
        (y1, z1), (y2, z2) = part[side]
        up = Vector((0, z1 - z2, y2 - y1)).normalized()
        cut = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, y1 / 1000, z1 / 1000), plane_no=up,
                                     clear_outer=side == "below", clear_inner=side == "above")
        bmesh.ops.triangulate(bm, faces=bmesh.ops.holes_fill(bm, edges=[e for e in cut["geom_cut"] if isinstance(e, bmesh.types.BMEdge)], sides=0)["faces"])
    above = "partOf" in part
    if part["layer"] in {"arteries", "veins", "nerves"} and NAME in {"leftHandSoftParts.json", "leftUpperArmSoftParts.json"} and (above or NAME == "leftHandSoftParts.json"):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
                               plane_co=(0, 0, CUT_Z), plane_no=(0, 0, 1), clear_outer=not above, clear_inner=above)
    result = bpy.data.meshes.new(part["id"])
    bm.to_mesh(result)
    bm.free()
    if "thin" in part:
        result, moved = thin(result, part["thin"])
        result.name = part["id"]
        print("THINNED", part["id"], "moved", *moved, "mm (average, most)")
    if "zones" in part:
        with open(os.path.join(here, "organ_zones.json"), encoding="utf-8") as f:
            in_zones(result, json.load(f)[part["zones"]], part.get("only"))
    if "nearest" in part:
        by_nearest(result, part["nearest"])
    result.polygons.foreach_set("use_smooth", [True] * len(result.polygons))
    result.color_attributes.active_color_index = 0
    return result


os.makedirs(out_dir, exist_ok=True)
built = []
for p in PARTS:
    if {"z", "o3d", "bp", "bp4", "made", "lines", "paths"} & p.keys():
        built.append((p, None, build(p)))
    for other in p["alone"] if isinstance(p.get("alone"), list) else [p["alone"]] if "alone" in p else []:
        row = {k: v for k, v in p.items() if k in {"id", "layer", "thin", "heads", "cartilage", "tendonInside", "of", "tendonFrom", "above", "below", "zones"}}
        built.append((p, other["region"], build({**row, **other})))
for layer in dict.fromkeys(p["layer"] for p in PARTS):
    bpy.ops.object.select_all(action="DESELECT")
    tris = 0
    for part, alone, mesh in built:
        if part["layer"] != layer:
            continue
        assert len(mesh.polygons), part["id"]
        obj = bpy.data.objects.new(("alone:" if alone else "export:") + part["id"], mesh)
        obj["partId"] = part["id"]
        if alone:
            obj["alone"] = alone
        bpy.context.scene.collection.objects.link(obj)
        obj.select_set(True)
        tris += sum(len(p.vertices) - 2 for p in mesh.polygons)
    path = os.path.join(out_dir, layer + ".glb")
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_extras=True,
        export_animations=False, export_materials="NONE", export_vertex_color="ACTIVE",
        export_active_vertex_color_when_no_material=True, export_texcoords=False,
    )
    print("EXPORTED", layer, tris, "triangles", os.path.getsize(path) // 1024, "KB")
