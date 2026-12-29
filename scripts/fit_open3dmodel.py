"""Finds how to fit the mirrored Open3DModel right arm to our left hand bones, and saves it.

Only one resize and one shift for all parts together: nothing is turned, bent or reshaped.
The fit uses the 14 finger bones, because its parts in our app lie on the fingers.

blender --background --factory-startup --disable-autoexec --python scripts/fit_open3dmodel.py
"""
import json
import os
import re
import sys

import bpy
import numpy as np

here = os.path.dirname(os.path.abspath(__file__))
sys.path.append(here)
from open3dmodel import read_parts  # noqa: E402

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(here, "..", "public", "models", "left-hand", "bones.glb"))
middle = lambda p: (p.min(0) + p.max(0)) / 2
ours = {
    o["partId"]: middle(np.array([o.matrix_world @ v.co for v in o.data.vertices]))
    for o in bpy.data.objects if o.type == "MESH" and "partId" in o
}
PHALANX = re.compile(r"(Proximal|Middle|Distal)_phalanx_of_(\d)")
theirs = {}
for name, (points, _) in read_parts(PHALANX.match).items():
    kind, finger = PHALANX.match(name).groups()
    theirs[f"{kind.lower()}-phalanx-{finger}"] = middle(np.array(points))
assert len(theirs) == 14, sorted(theirs)

a = np.array([theirs[k] for k in theirs])
b = np.array([ours[k] for k in theirs])
scale = ((a - a.mean(0)) * (b - b.mean(0))).sum() / ((a - a.mean(0)) ** 2).sum()
shift = b.mean(0) - scale * a.mean(0)
off = np.linalg.norm(a * scale + shift - b, axis=1) * 1000
print(f"FIT size {scale:.4f}, bone middles are {off.mean():.2f} mm apart on average, {off.max():.2f} mm at worst")
assert off.max() < 1
with open(os.path.join(here, "o3d_to_bones.json"), "w", encoding="utf-8") as f:
    json.dump({
        "about": "Fits the mirrored Open3DModel upper limb to the BodyParts3D 3.0 bones: point * scale + shift, in metres, Z up",
        "scale": float(scale), "shift": [float(x) for x in shift],
    }, f, indent=2)
    f.write("\n")
