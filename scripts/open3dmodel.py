"""Reads parts of the Open3DModel right arm and leg, and mirrors them to the left."""
import os

FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets-src", "open3dmodel")


def read_parts(wanted, limb="upper-limb"):
    """Returns {name: (points, faces)} for the names that wanted() accepts, in metres, Z up."""
    points, found, name = [], {}, None
    with open(os.path.join(FOLDER, limb, limb + ".obj"), encoding="utf-8", errors="replace") as f:
        for line in f:
            if line.startswith("v "):
                x, y, z = map(float, line.split()[1:4])
                points.append((-x, -z, y))  # -x mirrors right to left. Y is up in the file, Z in Blender.
            elif line.startswith(("o ", "g ")):
                name = line[2:].strip()
                if not wanted(name):
                    name = None
            elif name and line.startswith("f "):
                # A mirrored face is inside out, so turn it around.
                found.setdefault(name, []).append([int(p.split("/")[0]) - 1 for p in line.split()[1:]][::-1])
    parts = {}
    for name, faces in found.items():
        place = {old: new for new, old in enumerate(sorted({i for f in faces for i in f}))}
        own, faces = [points[i] for i in place], [[place[i] for i in f] for f in faces]
        # Some pieces are inside out in the source file and would look dark.
        if volume(own, faces) < 0:
            faces = [f[::-1] for f in faces]
        parts[name] = (own, faces)
    return parts


def volume(points, faces):
    """Above zero if the faces of a closed shape point outward."""
    total = 0
    for f in faces:
        ax, ay, az = points[f[0]]
        for i, j in zip(f[1:], f[2:]):
            (bx, by, bz), (cx, cy, cz) = points[i], points[j]
            total += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)
    return total / 6
