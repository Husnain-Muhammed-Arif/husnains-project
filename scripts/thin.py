"""Fewer triangles for the same shape, with a measurement of how far the surface moved."""
import bpy
from mathutils.bvhtree import BVHTree


def surface(mesh):
    return BVHTree.FromPolygons([v.co for v in mesh.vertices], [p.vertices[:] for p in mesh.polygons])


def thin(mesh, triangles):
    """The new mesh, and how far the surface moved in mm: average and most."""
    obj = bpy.data.objects.new("thin", mesh)
    bpy.context.scene.collection.objects.link(obj)
    change = obj.modifiers.new("thin", "DECIMATE")
    change.ratio = triangles / sum(len(p.vertices) - 2 for p in mesh.polygons)
    bpy.context.view_layer.update()
    less = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(obj)
    moved = []
    for one, other in ((mesh, less), (less, mesh)):
        tree = surface(other)
        moved += [1000 * tree.find_nearest(v.co)[3] for v in one.vertices]
    return less, [round(sum(moved) / len(moved), 4), round(max(moved), 3)]
