"""Export the bones of one region from one source to a GLB file.

Shapes are not edited. Points sitting at the same place are joined, shading is
smoothed, and Z-Anatomy's own modifiers are applied as its authors set them.
A bone with "thin" in the list gets that many triangles, because a phone cannot draw more.
The report then says how far the surface moved.

blender --background --factory-startup --disable-autoexec [Startup.blend] \
    --python scripts/export_bones.py -- <z|bp|bpstl> <source folder> <out.glb> <report.json> [leftHandBones.json]
"""
import csv
import json
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from thin import thin  # noqa: E402

source, folder, out_glb, out_report, *more = sys.argv[sys.argv.index("--") + 1:]
here = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(here, "..", "src", "data", more[0] if more else "leftHandBones.json"), encoding="utf-8") as f:
    BONES = json.load(f)


def clean(mesh):
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.to_mesh(mesh)
    bm.free()
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.materials.clear()
    mesh.update()
    return mesh


def from_z(bone):
    obj = bpy.data.objects[bone["z"]]
    # A fresh, always visible copy, so hidden objects still get their modifiers.
    copy = obj.copy()
    matrix = obj.matrix_world.copy()
    bpy.context.scene.collection.objects.link(copy)
    copy.hide_viewport = False
    bpy.context.view_layer.update()
    evaluated = copy.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = bpy.data.meshes.new_from_object(evaluated)
    mesh.transform(matrix)
    if matrix.determinant() < 0:
        mesh.flip_normals()
    bpy.data.objects.remove(copy)
    return clean(mesh)


def bp_files():
    files = {}
    with open(os.path.join(folder, "partof_element_parts.txt"), encoding="utf-8-sig") as f:
        for row in csv.DictReader(f, delimiter="\t"):
            files.setdefault(row["name"], set()).add(row["element file id"])
    return files


def from_bp(bone, side, files):
    name = bone["bp"].replace("#", side) if "#" in bone["bp"] else f"{side} {bone['bp']}"
    ids = sorted(files[name])
    assert len(ids) == 1, (name, ids)
    path = os.path.join(folder, "unpacked", "partof_BP3D_4.0_obj_99", ids[0] + ".obj")
    before = set(bpy.data.objects)
    bpy.ops.wm.obj_import(filepath=path, forward_axis="Y", up_axis="Z")
    new = [o for o in bpy.data.objects if o not in before]
    assert len(new) == 1, (name, new)
    mesh = new[0].data.copy()
    bpy.data.objects.remove(new[0])
    mesh.transform(Matrix.Scale(0.001, 4))  # millimetres to metres
    return clean(mesh), ids[0]


def from_stl(bone):
    before = set(bpy.data.objects)
    bpy.ops.wm.stl_import(filepath=os.path.join(folder, bone["fma"] + ".stl"),
                          forward_axis="Y", up_axis="Z")
    new = [o for o in bpy.data.objects if o not in before]
    assert len(new) == 1, (bone["id"], new)
    mesh = new[0].data.copy()
    bpy.data.objects.remove(new[0])
    mesh.transform(Matrix.Scale(0.001, 4))  # millimetres to metres
    return clean(mesh)


def centre(mesh):
    total = Vector()
    for v in mesh.vertices:
        total += v.co
    return total / len(mesh.vertices)


def mirror_gap_mm(left, right):
    """Average gap between the left bone and a mirrored right bone, centres aligned."""
    cl, cr = centre(left), centre(right)
    tree = KDTree(len(right.vertices))
    for i, v in enumerate(right.vertices):
        p = v.co - cr
        tree.insert(Vector((-p.x, p.y, p.z)), i)
    tree.balance()
    gaps = [tree.find(v.co - cl)[2] for v in left.vertices]
    return 1000 * sum(gaps) / len(gaps)


files = bp_files() if source == "bp" else None
report, meshes = [], []
for bone in BONES:
    row = {"id": bone["id"]}
    if source == "z":
        mesh = from_z(bone)
    elif source == "bpstl":
        mesh = from_stl(bone)
    else:
        mesh, row["file"] = from_bp(bone, "left", files)
        right, _ = from_bp(bone, "right", files)
        row["mirror_gap_mm"] = round(mirror_gap_mm(mesh, right), 3)
    if "thin" in bone:
        less, row["moved_mm"] = thin(mesh, bone["thin"])
        mesh = clean(less)
        print("THIN", bone["id"], "average and most, in mm:", row["moved_mm"])
    row["verts"] = len(mesh.vertices)
    row["tris"] = sum(len(p.vertices) - 2 for p in mesh.polygons)
    row["centre_mm"] = [round(1000 * v, 2) for v in centre(mesh)]
    row["points_mm"] = [[round(1000 * c, 3) for c in v.co] for v in mesh.vertices]
    report.append(row)
    meshes.append((bone, mesh))

bpy.ops.object.select_all(action="DESELECT")
for bone, mesh in meshes:
    obj = bpy.data.objects.new("export:" + bone["id"], mesh)
    obj["partId"] = bone["id"]
    obj["label"] = bone["name"]
    bpy.context.scene.collection.objects.link(obj)
    obj.select_set(True)

os.makedirs(os.path.dirname(out_glb), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=out_glb, export_format="GLB", use_selection=True,
    export_extras=True, export_animations=False, export_materials="NONE",
)
with open(out_report, "w", encoding="utf-8") as f:
    json.dump(report, f)
print("EXPORTED", len(meshes), "bones,", sum(r["tris"] for r in report), "triangles")
