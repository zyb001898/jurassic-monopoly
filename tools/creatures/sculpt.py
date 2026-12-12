"""Offline sculpting tools for the island wildlife. Metres, +X towards the nose, +Y up.
The game only consumes the GLB. No Python runtime is needed by the build or the player.
"""

from __future__ import annotations
import json
from math import sin, cos
import struct
import numpy as np
from scipy import ndimage as ndi
from skimage.measure import marching_cubes
from fast_simplification import simplify


def unit(v):
    return v / np.maximum(1e-6, np.linalg.norm(v, axis=-1, keepdims=True))


def sat(x):
    return np.clip(x, 0, 1)


def smooth(a, b, x):
    t = sat((x - a) / (b - a))
    return t * t * (3 - 2 * t)


def color(value):
    if isinstance(value, str):
        return np.array(list(bytes.fromhex(value.lstrip("#"))), dtype="f") / 255.0
    return np.asarray(value, dtype="f")


def tint(a, b, t):
    return color(a) + (color(b) - color(a)) * sat(np.asarray(t))[..., None]


def rot(x=0, y=0, z=0):
    return (
        np.array([[cos(z), -sin(z), 0], [sin(z), cos(z), 0], [0, 0, 1]])
        @ np.array([[cos(y), 0, sin(y)], [0, 1, 0], [-sin(y), 0, cos(y)]])
        @ np.array([[1, 0, 0], [0, cos(x), -sin(x)], [0, sin(x), cos(x)]])
    )


class Clay:
    """Local signed-distance stamps, with paired material fields and smooth CSG seams."""

    def __init__(self, name, palette, spine, *, grid=0.021, bounds=None):
        self.name = name
        self.palette = palette
        self.spine = np.asarray(spine).T
        self.grid = grid
        lo, hi = bounds or ((-3.55, -0.23, -1.6), (3.25, 4.34, 1.6))
        self.lo = np.asarray(lo, dtype="f")
        self.axes = [np.arange(start, stop, grid, dtype="f") for start, stop in zip(lo, hi)]
        shape = tuple(map(len, self.axes))
        self.sdf = np.full(shape, 3.0, dtype="f")
        self.pigment = np.zeros(shape, dtype="u1")
        self.swatches = ["body"]
        self.rig = {
            "name": name,
            "eyes": [],
            "nose": [],
            "teeth": [],
            "pivot": [0.84, 1.64, 0],
            "tail": [-1.1, 1.38, 0],
            "style": "land",
            "skin": palette[0],
            "spine": spine,
            "spot": palette[4],
        }

    def stamp(self, center, span, field, blend, paint, carve):
        center = np.array(center, dtype="f")
        span = np.asarray(span) + max(0.15, blend * 1.6)
        cut = tuple(
            slice(max(0, int((a - b - c) / self.grid)), max(0, int((a + b - c) / self.grid) + 2))
            for a, b, c in zip(center, span, self.lo)
        )
        x, y, z = [axis[s] - c for axis, s, c in zip(self.axes, cut, center)]
        if min(len(x), len(y), len(z)) < 1:
            raise ValueError((self.name, center))
        f = field(x[:, None, None], y[None, :, None], z[None, None, :])
        current = self.sdf[cut]
        pigment = self.pigment[cut]
        if paint not in self.swatches:
            self.swatches.append(paint)
        index = self.swatches.index(paint)
        if carve:
            # Subtract from the current shape. Only the inside of the cut takes the cavity colour.
            f = -f
            overlap = np.maximum(blend - np.abs(f - current), 0)
            pigment[f > current] = index
            np.maximum(current, f, out=current)
            if blend:
                current += (0.25 / blend) * overlap**2
        else:
            pigment[f < current] = index
            if blend:
                overlap = np.maximum(blend - np.abs(f - current), 0)
                np.minimum(current, f, out=current)
                current -= (0.25 / blend) * overlap**2
            else:
                np.minimum(current, f, out=current)

    def mass(
        self,
        center,
        radii,
        *,
        turn=(0, 0, 0),
        blend=0.11,
        paint="body",
        carve=False,
        power=2.0,
        squeeze=(0, 0, 0),
    ):
        r = np.array(radii)
        matrix = rot(*turn)

        def shape(x, y, z):
            unrotated = (x, y, z)
            a, b, c = [sum(v * w for v, w in zip(unrotated, row) if w != 0) / k for row, k in zip(matrix.T, r)]
            u, v, w = squeeze
            if u:
                c = c / np.clip(1 + u * a, 0.25, 1.8)
            if v:
                a = a / np.clip(1 + v * b, 0.25, 1.8)
            if w:
                b = b / np.clip(1 + w * a, 0.25, 1.8)
            if power == 2:
                return (np.sqrt(a * a + b * b + c * c) - 1) * min(r)
            return ((np.abs(a) ** power + np.abs(b) ** power + np.abs(c) ** power) ** (1 / power) - 1) * min(r)

        self.stamp(center, np.abs(matrix) @ r * (1 + max(map(abs, squeeze)) / 2), shape, blend, paint, carve)

    def sweep(self, points, *, blend=0.09, paint="body", scale=(1.0, 1.0, 1.0), carve=False):
        """Tapered curve with elliptical sections. Point=(x,y,z,r)."""
        scale = np.asarray(scale, dtype="f")
        for p, q in zip(points, points[1:]):
            a, b = np.asarray(p[:3], dtype="f"), np.asarray(q[:3], dtype="f")
            start, end = p[3], q[3]
            d = (b - a) / scale
            length2 = d @ d
            if length2 < 1e-10:
                continue

            def shape(x, y, z):
                x, y, z = [(v + 0.5 * dx) / r for v, dx, r in zip((x, y, z), b - a, scale)]
                da = (x * d[0] + y * d[1] + z * d[2]) / length2
                h = np.clip(da, 0, 1)
                px, py, pz = (x - h * d[0]), (y - h * d[1]), (z - h * d[2])
                return (np.sqrt(px * px + py * py + pz * pz) - (start + (end - start) * h)) * min(scale)

            self.stamp((a + b) * 0.5, np.abs(b - a) * 0.5 + max(start, end) * scale, shape, blend, paint, carve)

    def shell(self, coords, thickness, *, offset=0, tilt=0, dip=0, axis="z", blend=0.04, paint="crest"):
        """Convex in-plane silhouette with a bevelled, arched edge (sails, pinions, fins)."""
        pts = np.asarray(coords)
        mid = np.array([*(pts.max(0) + pts.min(0)) * 0.5, offset])
        bounds = [*(pts.max(0) - pts.min(0)) * 0.5, 0]
        bounds[2] = thickness + abs(tilt) * bounds[1] + abs(dip) * bounds[0]
        pts = pts - mid[:2]
        edges = []
        for p, q in zip(pts, np.roll(pts, -1, axis=0)):
            d = q - p
            n = unit(np.array([d[1], -d[0]]))
            if p @ n < 0:
                n = -n
            edges.append((p @ n, *n))
        order = {"x": [2, 1, 0], "y": [0, 2, 1], "z": [0, 1, 2]}[axis]

        def shape(*xyz):
            u, v, w = [xyz[k] for k in order]
            rim = -50
            for c, a, b in edges:
                rim = np.maximum(rim, u * a + v * b - c)
            return (
                np.sqrt(np.maximum(rim, 0) ** 2 + (w - v * tilt - u * dip) ** 2)
                - thickness
                - np.minimum(0.055, np.maximum(-rim, 0) * 0.12)
            )

        self.stamp(mid[order], np.asarray(bounds)[order], shape, blend, paint, False)

    def eye(self, x, y, z, r, *, yaw=0.27, hue="ffb346", brow=True):
        self.rig["eyes"] = [x, y, z, r, yaw, hue]
        for side in (-1, 1):
            if brow:
                self.mass(
                    (x - 0.01, y + r * 0.98, z * side * 0.92),
                    (r * 1.62, r * 0.51, r * 0.7),
                    turn=(0, yaw * side, -0.17),
                    paint="brow",
                    blend=r * 0.36,
                )
            self.mass(
                (x, y, z * side),
                (r * 1.05, r * 1.185, r * 0.76),
                turn=(0, yaw * side, 0),
                carve=True,
                blend=0.02,
                paint="socket",
            )

    def nostrils(self, x, y, z, r, yaw=0.39):
        self.rig["nose"] = [x, y, z, r, yaw]
        for side in (-1, 1):
            self.mass(
                (x, y, z * side),
                (r * 1.3, r * 0.87, r * 0.99),
                turn=(0, side * yaw, 0.52),
                blend=0.008,
                paint="socket",
                carve=True,
            )

    def surface(self, target, texture):
        # Closed, gently softened field. Validate its boundary to catch clipped tail tips.
        if self.rig["style"] == "land":
            # Trim and bevel the sole against the floor, so every stance really bears weight.
            floor = -0.002 - self.axes[1][None, :, None]
            overlap = np.maximum(0.047 - np.abs(floor - self.sdf), 0)
            field = np.maximum(floor, self.sdf) + overlap * overlap * (0.25 / 0.047)
            del overlap
        else:
            field = self.sdf
        field = ndi.gaussian_filter(field, 0.88)
        for axis in range(3):
            if np.min(np.take(field, [0, -1], axis=axis)) < 0:
                raise ValueError(f"{self.name}: part clipped on axis {axis}")
        pts, faces, _, _ = marching_cubes(field, 0, allow_degenerate=False, gradient_direction="ascent")
        # Ignore tiny, detached isosurfaces around the thinnest spike tips.
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components

        adjacency = coo_matrix(
            (np.ones(faces.size, dtype="u1"), (faces.ravel(), np.roll(faces, -1, axis=1).ravel())),
            shape=(len(pts), len(pts)),
        )
        count, island = connected_components(adjacency, directed=False)
        if count > 1:
            keep = island == np.bincount(island).argmax()
            if len(pts) - keep.sum() > 100:
                raise ValueError(f"{self.name}: detached body parts")
            faces = (np.cumsum(keep) - 1)[faces[keep[faces[:, 0]]]]
            pts = pts[keep]
        pts, faces = simplify(
            np.ascontiguousarray(pts, dtype="d"),
            np.ascontiguousarray(faces, dtype="i"),
            target_count=min(target, len(faces) - 2),
            agg=6,
        )
        pts = pts.astype("f")
        # Reproject a fraction of the decimation error to retain the rounded silhouettes.
        grad = np.array([ndi.map_coordinates(g, pts.T, order=1) for g in np.gradient(field)]).T
        normal = unit(grad)
        if target > 7000:
            pts -= (
                normal
                * np.clip(ndi.map_coordinates(field, pts.T, order=1)[:, None] / self.grid, -0.7, 0.7)
                * 0.68
            )
        faces = faces.astype("u2")
        a, b, c = pts[faces].transpose(1, 0, 2)
        if (np.cross(b - a, c - a) * normal[faces[:, 0]]).sum() < 0:
            faces = faces[:, [2, 1, 0]]
        labels = ndi.map_coordinates(self.pigment, pts.T, order=0)
        coords = pts * self.grid + self.lo
        colors = texture(self, coords, normal, labels)
        # Near-field visibility at three radii. The cast contact darkening survives animation.
        occ = np.zeros(len(coords), dtype="f")
        N = 18 if target > 8000 else 9
        for i in range(N):
            y = 1 - (i + 0.5) * 2 / N
            a = i * 2.39996323
            v = np.array([cos(a) * (1 - y * y) ** 0.5, y, sin(a) * (1 - y * y) ** 0.5], dtype="f")
            weight = (normal * v).sum(1)
            take = weight > 0.01
            for r, f in ((0.076, 0.45), (0.22, 0.35), (0.43, 0.2)):
                sample = pts[take] + v * r / self.grid
                hit = ndi.map_coordinates(field, sample.T, order=1, cval=2.0)
                occ[take] += np.clip((0.016 - hit) / 0.035, 0, 1) * weight[take] * f
        occ = sat(occ * 4 / N)
        colors *= 1 - occ[:, None] * np.array([0.41, 0.48, 0.46])
        return coords, normal, np.round(sat(colors) ** 2.2 * 255).astype("u1"), faces


class Gltf:
    """One GLB with two meshes per species. No textures or non-standard extensions."""

    def __init__(self):
        self.doc = {
            "asset": {"version": "2.0", "generator": "Valley Park • illustrated wildlife"},
            "scene": 0,
            "scenes": [{"name": "Field collection", "nodes": []}, {"name": "Distant LOD", "nodes": []}],
            "nodes": [],
            "meshes": [],
            "accessors": [],
            "bufferViews": [],
            "buffers": [],
            "materials": [
                {
                    "name": "Hand-painted vinyl",
                    "pbrMetallicRoughness": {"metallicFactor": 0, "roughnessFactor": 0.68},
                }
            ],
        }
        self.body = bytearray()

    def accessor(self, a, typ, target=34962):
        a = np.ascontiguousarray(a)
        idx = len(self.doc["accessors"])
        view = {"buffer": 0, "byteOffset": len(self.body), "byteLength": a.nbytes, "target": target}
        self.doc["bufferViews"].append(view)
        info = {
            "bufferView": idx,
            "componentType": {"f": 5126, "B": 5121, "H": 5123}[a.dtype.char],
            "count": len(a),
            "type": typ,
        }
        if a.dtype.char == "B":
            info["normalized"] = True
        if a.dtype.char == "f":
            info.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        self.doc["accessors"].append(info)
        self.body += a.tobytes()
        self.body += b"\0" * (-len(self.body) % 4)
        return idx

    def model(self, name, rig, lod, data, offset):
        pts, normals, colors, faces = data
        colors = np.c_[colors, np.full(len(colors), 255, dtype="u1")]
        primitive = {
            "attributes": {
                "POSITION": self.accessor(pts, "VEC3"),
                "NORMAL": self.accessor(normals, "VEC3"),
                "COLOR_0": self.accessor(colors, "VEC4"),
            },
            "indices": self.accessor(faces.ravel(), "SCALAR", 34963),
            "material": 0,
        }
        idx = len(self.doc["meshes"])
        self.doc["meshes"].append({"name": name, "primitives": [primitive]})
        self.doc["scenes"][lod]["nodes"].append(idx)
        self.doc["nodes"].append({"name": name, "mesh": idx, "extras": rig, "translation": offset})

    def save(self, path):
        self.doc["buffers"] = [{"byteLength": len(self.body)}]
        js = json.dumps(self.doc, ensure_ascii=False, separators=(",", ":")).encode()
        js += b" " * (-len(js) % 4)
        with open(path, "wb") as f:
            f.write(struct.pack("<4sIIII", b"glTF", 2, 28 + len(js) + len(self.body), len(js), 0x4E4F534A))
            f.write(js)
            f.write(struct.pack("<II", len(self.body), 0x004E4942))
            f.write(self.body)
