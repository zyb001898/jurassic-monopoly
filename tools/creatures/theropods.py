"""Theropods share a pelvis and digitigrade leg construction. Each has its own silhouette."""

import numpy as np
from sculpt import Clay

PAINT = {
    "rex": ("ec743a", "813240", "ffdfa3", "e95732", "ffcc61"),
    "carno": ("ae4541", "422b43", "fcbf7d", "ec5832", "ffa134"),
    "raptor": ("298693", "243c60", "fee3af", "ef6f35", "fecc51"),
    "spino": ("489b87", "164c57", "f3db94", "e55a38", "ffbb43"),
}


def hindleg(m, s, stride, heavy, sickle=False):
    hip = -0.29 + stride * 0.28
    knee = 0.14 + stride * 0.82
    heel = -0.39 + stride
    toe = -0.16 + stride
    q = heavy
    # Outward turn at the hip, calf under the centre of mass and raised hock.
    m.mass((hip, 1.22, s * 0.434), (0.405 * q, 0.665 * q, 0.342 * q), turn=(-s * 0.14, 0.0, 0.412), blend=0.20)
    m.sweep(
        [
            (hip - 0.06, 1.43, s * 0.443, 0.335 * q),
            (knee, 1.015, s * 0.49, 0.285 * q),
            (knee - 0.077, 0.888, s * 0.501, 0.234 * q),
            (heel, 0.49, s * 0.505, 0.157 * q),
            (toe - 0.047, 0.215, s * 0.487, 0.132 * q),
        ],
        blend=0.106,
    )
    m.mass(
        (knee * 0.53 + heel * 0.47, 0.736, s * 0.521),
        (0.193 * q, 0.309 * q, 0.189 * q),
        turn=(0, 0, -0.893),
        blend=0.069,
    )
    m.mass((toe, 0.144, s * 0.488), (0.244, 0.14, 0.185 * q), blend=0.082)
    for i in (-1, 0, 1):
        d = 1 if i == 0 else 0.73
        spread = s * (0.494 + i * 0.164 * q)
        tipx = toe + 0.347 * d
        if sickle and i == -1:
            m.sweep(
                [
                    (toe, 0.15, s * 0.446, 0.075),
                    (tipx - 0.08, 0.23, spread, 0.084),
                    (tipx + 0.03, 0.273, spread, 0.073),
                ],
                blend=0.039,
            )
            m.sweep(
                [
                    (tipx, 0.248, spread, 0.078),
                    (tipx + 0.095, 0.337, spread, 0.052),
                    (tipx + 0.117, 0.437, spread, 0.017),
                ],
                blend=0.019,
                paint="toe",
            )
            continue
        m.sweep(
            [(toe, 0.14, s * (0.49 + i * 0.09 * q), 0.10 * q), (tipx - 0.07, 0.095 * q, spread, 0.092 * q)],
            scale=(1, 1, 0.81),
            blend=0.04,
        )
        m.sweep(
            [(tipx - 0.02, 0.101 * q, spread, 0.081 * q), (tipx + 0.086, 0.041 * q, spread, 0.027 * q)],
            scale=(1, 0.85, 0.71),
            blend=0.019,
            paint="toe",
        )


def arms(m, s, name):
    if name == "carno":
        m.sweep(
            [
                (0.55, 1.52, 0.385 * s, 0.101),
                (0.644, 1.356, 0.492 * s, 0.066),
                (0.593, 1.234, 0.486 * s, 0.039),
            ],
            blend=0.055,
        )
        return
    long = name in ("spino", "raptor")
    arm = 0.86 if long else 0.55
    elbow = (0.55, 1.36, 0.58 * s, 0.099)
    end = (0.6 + 0.47 * arm, 1.24 - 0.12 * arm, 0.597 * s, 0.093)
    m.mass((0.47, 1.62, 0.434 * s), (0.174, 0.232, 0.149), turn=(0, 0, 0.2), blend=0.12)
    m.sweep([(0.504, 1.618, 0.401 * s, 0.145), elbow, end], blend=0.048)
    if name == "raptor":
        for i in range(7):
            k = i / 6
            x = 0.47 + k * 0.43
            m.mass(
                (x - 0.165, 1.238 - 0.194 * k, 0.67 * s),
                (0.399 - 0.105 * k, 0.066, 0.064),
                turn=(0, -0.146 * s, 0.527 + k * 0.67),
                blend=0.019,
                paint="crest" if i % 2 else "fin",
            )
    for k in range(3 if long else 2):
        x, y, z, r = end
        a = x + 0.089 - k * 0.04
        b = z + s * (k - 0.72) * 0.063
        m.sweep([(x, y, z, 0.061), (a, y - 0.074, b, 0.04)], blend=0.02)
        m.sweep(
            [(a, y - 0.066, b, 0.043), (a + 0.026, y - 0.152, b, 0.029), (a - 0.018, y - 0.202, b, 0.01)],
            paint="toe",
            blend=0.012,
        )


def fit_dentition(m, x, y, L, H, W, edges, croc):
    """Sample the signed surface at each gum line. Fit a curved dental arc wholly
    behind the enamel margin, then verify the circumference of every buried root."""
    import numpy as np
    from scipy.ndimage import map_coordinates

    def sdf(xyz):
        return map_coordinates(m.sdf, ((np.asarray(xyz) - m.lo) / m.grid).T, order=1, cval=1.0)

    for upper in (True, False):
        sign = 1 if upper else -1
        scale = min(H * 0.129, L * 0.054, 0.057) * (1.0 if upper else 0.72)
        n = (10 if croc else 7) if upper else (7 if croc else 5)
        end = (0.944 if croc else 0.918) if upper else 0.856
        start = 0.413 if upper else 0.482
        gums = []
        for u in np.linspace(start - 0.03, end, 25):
            floor, roof = edges(u)
            px = x + L * u
            line = y + (roof if upper else floor)
            candidates = np.linspace(0, W * 1.16, 93)
            samples = np.column_stack([np.full(93, px), np.full(93, line + sign * 0.027), candidates])
            inside = sdf(samples) < -0.007
            if not np.any(inside):
                continue
            edge = candidates[inside][-1]
            z = max(0.02, edge - scale * 1.098 - 0.012)
            z *= 1.0 - 0.82 * max(0, (u - end + 0.098) / 0.098) ** 2.18
            gums.append([float(px), float(line + sign * scale * 0.222), float(z)])
        if len(gums) < 9:
            raise ValueError(m.name + " gum line collapsed")
        gums[-1][2] = 0.0
        m.rig.setdefault("gums", []).append([sign, float(scale * 0.679), gums])
        # Equidistant across the curve, including teeth on the front of the upper arch.
        curve = np.array(gums)
        along = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(curve, axis=0), axis=1))]
        step = along[-1] / n
        for j in range(n):
            if not upper and (j % 2 == 0 or j == n - 1):
                continue
            ax, ay, az = (float(np.interp((j + 0.5) * step, along, d)) for d in curve.T)
            size = (0.77 if j % 3 == 1 else 1.03) if upper else 0.83
            r = float(min(scale * size, step * 0.357))
            floor, roof = edges((ax - x) / L)
            depth = r * 1.46 + 0.023
            # Shift inward only where the lip curves away. No flat cap should be visible.
            circles = np.arange(16) * np.pi / 8
            for _ in range(10):
                ring = np.column_stack(
                    [ax + r * np.cos(circles), np.full(16, ay + sign * depth), az + r * np.sin(circles)]
                )
                if np.max(sdf(ring)) < -0.013:
                    break
                az = max(r, az - 0.012)
                ax -= 0.006
            else:
                raise ValueError(m.name + " exposed root at " + str((ax, ay, az)))
            length = (roof - floor) * (0.67 if upper else 0.381) * size
            m.rig["teeth"].append([ax, ay, az, r, -sign * float(length), depth])


def muzzle(m, x, y, length, height, width, *, croc=False, yaw=0.0, gap=0.14):
    # The lips and lower jaw meet at the hinge. The red interior is inset, not painted on the sides.
    L, H, W = length, height, width
    at = lambda u, v, w: (x + L * u, y + H * v + L * u * yaw, W * w)
    angle = yaw
    m.mass(
        at(0.47, 0.61, 0),
        (0.547 * L, 0.666 * H, W),
        power=2.6,
        turn=(0, 0, angle),
        squeeze=(-0.14 if croc else -0.192, 0, -0.13),
        blend=0.127,
    )
    if croc:
        m.mass(at(0.879, 0.41, 0), (0.182 * L, 0.61 * H, 0.985 * W), turn=(0, 0, angle), blend=0.084)
    m.mass(
        at(0.438, -0.549, 0),
        (0.534 * L, 0.481 * H, 0.922 * W),
        power=2.62,
        turn=(0, 0, angle - gap * 0.43),
        squeeze=(-0.13, 0, -0.067),
        blend=0.078,
        paint="jaw",
    )
    # Fuse the muzzle first. Sculpt both lips with one expanding, curved bite so there
    # are no detached slivers. The cut material also lines the palate.
    m.mass(
        at(0.517, -0.109, 0),
        (0.438 * L, 0.47 * H, 0.936 * W),
        power=2.52,
        turn=(0, 0, angle),
        blend=0.065,
        paint="jaw",
        squeeze=(-0.12, 0, -0.05),
    )
    hinge = 0.285

    def edges(u):
        k = np.clip((u - hinge) / 0.712, 0, 1)
        width = H * (0.066 + 0.325 * k**0.614)
        mid = H * (-0.087 - 0.048 * k) + L * u * yaw
        return mid - width, mid + width

    def cavity(dx, dy, dz):
        u = dx / L + 0.681
        floor, roof = edges(np.maximum(u, hinge))
        return np.maximum(np.maximum(floor - dy, dy - roof), (hinge - u) * L)

    m.stamp([x + L * 0.681, y, 0], [L * 0.52, H * 1.46, W * 1.25], cavity, 0.021, "mouth", True)
    m.mass(
        at(0.37, -0.361, 0),
        (0.298 * L, 0.277 * H, 0.53 * W),
        turn=(0, 0, angle - 0.071),
        blend=0.043,
        paint="mouth",
    )
    m.mass(
        at(0.578, -0.438, 0),
        (0.287 * L, 0.122 * H, 0.592 * W),
        turn=(0, 0, angle - 0.049),
        blend=0.019,
        paint="tongue",
        squeeze=(-0.075, 0, 0),
    )
    m.rig["bite"] = [x + L * hinge, y + L * hinge * yaw - 0.099 * H, yaw, L]
    fit_dentition(m, x, y, L, H, W, edges, croc)
    m.nostrils(*at(0.86, 0.886, 0.738 if croc else 0.621), min(W * 0.147, 0.058), 0.597)


def theropod(name, grid=0.02):
    carno = name == "carno"
    rex = name == "rex"
    spino = name == "spino"
    raptor = name == "raptor"
    thick = {"rex": 1.0, "raptor": 0.669, "spino": 0.823, "carno": 0.87}[name]
    tail_y = 1.79 if raptor else 0.94 if carno else 1.12
    spine = [
        (-3.25, tail_y, 0.09),
        (-2.68, tail_y - 0.09, 0.144),
        (-2.08, 1.27, 0.236),
        (-1.14, 1.46, 0.39),
        (-0.3, 1.49, 0.686 * thick),
        (0.34, 1.54, 0.606 * thick),
        (0.883, 1.91 if not spino else 1.67, 0.47),
        (1.27, 2.262 if not spino else 1.89, 0.561),
        (2.73, 2.303 if not spino else 1.886, 0.423),
    ]
    m = Clay(name, PAINT[name], spine, grid=grid)
    m.rig.update(pivot=[0.766, 1.815 if not spino else 1.65, 0], tail=[-0.851, 1.46, 0])
    m.mass(
        (-0.095, 1.489, 0),
        (1.086, 0.658 * thick, 0.551 * thick),
        turn=(0, 0, 0.098),
        power=2.11,
        blend=0.145,
        squeeze=(-0.09, 0, 0.084),
    )
    m.mass((0.36, 1.53, 0), (0.633, 0.631 * thick, 0.49 * thick), turn=(0, 0, 0.32), blend=0.155)
    for s in (-1, 1):
        hindleg(m, s, 0.18 * s, thick, raptor)
        arms(m, s, name)
    # Muscular tail root with an S-curve and a narrow, lifted distal tip.
    from scipy.interpolate import PchipInterpolator
    import numpy as np

    tail = [
        [-0.503, 1.49, 0, 0.561 * thick],
        [-1.052, 1.45, -0.052, 0.393 * thick],
        [-1.69, 1.39, -0.148, 0.278 * thick],
        [-2.16, (1.33 + tail_y) * 0.5, -0.083, 0.201 * thick],
        [-2.67, tail_y - 0.067, 0.156, 0.134 * thick],
        [-3.034, tail_y + 0.005, 0.449, 0.067],
        [-3.252, tail_y + 0.129, 0.566, 0.018],
    ]
    path = PchipInterpolator(np.arange(7), tail)(np.linspace(0, 6, 16))
    m.sweep(path, scale=(1, 1, 0.841), blend=0.029)
    if spino:
        m.sweep(
            [
                (-1.163, 1.533, -0.081, 0.267),
                (-1.873, 1.551, -0.108, 0.224),
                (-2.216, 1.405, -0.056, 0.19),
                (-2.549, 1.278, 0.09, 0.156),
                (-2.816, 1.2, 0.252, 0.083),
            ],
            scale=(1, 1.63, 0.46),
            blend=0.086,
            paint="fin",
        )
        m.shell(
            [
                (-1.26, 1.69),
                (-1.09, 2.293),
                (-0.78, 2.879),
                (-0.484, 3.097),
                (-0.125, 3.176),
                (0.291, 3.106),
                (0.608, 2.872),
                (0.766, 2.439),
                (0.816, 1.76),
            ],
            0.096,
            paint="crest",
            blend=0.118,
        )
        for i in range(11):
            x = -1.05 + i * 0.16
            y = 3.197 - 1.19 * (x + 0.168) ** 2
            m.sweep(
                [(x, 1.814, 0, 0.094), (x + 0.126, y - 0.074, 0, 0.101)],
                scale=(0.61, 1.0, 1.49),
                blend=0.038,
                paint="crest",
            )
        m.sweep([(0.55, 1.66, 0, 0.466), (0.935, 1.85, 0, 0.367), (1.276, 1.963, 0, 0.381)], blend=0.134)
        m.mass((1.38, 2.002, 0), (0.48, 0.429, 0.387), turn=(0, 0, 0.038), blend=0.12)
        m.sweep(
            [(1.333, 2.31, 0, 0.124), (1.606, 2.514, 0, 0.085), (1.781, 2.259, 0, 0.069)],
            scale=(1, 1, 0.716),
            blend=0.064,
            paint="crest",
        )
        muzzle(m, 1.418, 1.877, 1.341, 0.272, 0.269, croc=True, yaw=-0.061, gap=0.055)
        m.eye(1.488, 2.136, 0.346, 0.128, hue="feb94b")
    else:
        y = 2.313 if rex else 2.365 if carno else 2.247
        r = 0.641 if rex else 0.514 if carno else 0.387
        m.sweep(
            [
                (0.394, 1.668, 0, 0.493 * thick),
                (0.679, 1.968, 0, 0.405 * thick),
                (0.881, y - 0.099, 0, 0.478 * thick),
                (1.224, y + 0.064, 0, 0.407 * thick),
            ],
            blend=0.144,
        )
        m.mass((1.33, y, 0), (r * 1.123, r, r * 0.932), turn=(0, 0, -0.025), blend=0.188, power=2.29)
        if rex:
            muzzle(m, 1.374, 2.172, 1.216, 0.466, 0.49, yaw=0.029, gap=0.119)
            for side in (-1, 1):
                m.mass((1.249, 2.192, 0.424 * side), (0.299, 0.326, 0.169), turn=(0, 0, 0.275), blend=0.12)
                m.sweep(
                    [
                        (1.10, 2.657, 0.339 * side, 0.112),
                        (1.397, 2.753, 0.434 * side, 0.122),
                        (1.679, 2.651, 0.362 * side, 0.078),
                    ],
                    blend=0.113,
                    paint="brow",
                )
            m.eye(1.492, 2.505, 0.549, 0.169, hue="ffba46")
        elif carno:
            muzzle(m, 1.395, 2.222, 0.777, 0.376, 0.369, yaw=-0.051, gap=0.059)
            for side in (-1, 1):
                m.mass((1.30, 2.834, 0.352 * side), (0.22, 0.195, 0.197), paint="armor", blend=0.081)
                m.sweep(
                    [
                        (1.317, 2.875, 0.394 * side, 0.179),
                        (1.282, 3.04, 0.609 * side, 0.117),
                        (1.246, 3.161, 0.769 * side, 0.065),
                        (1.176, 3.317, 0.904 * side, 0.016),
                    ],
                    paint="horn",
                    blend=0.058,
                )
            m.eye(1.461, 2.49, 0.452, 0.144, hue="ffc832")
        else:
            muzzle(m, 1.366, 2.131, 0.961, 0.245, 0.271, yaw=-0.047, gap=0.056)
            m.eye(1.44, 2.339, 0.339, 0.137, hue="fd8c3b")
            for i in range(3):
                m.mass(
                    (1.072 - 0.062 * i, 2.606 - 0.105 * i, 0),
                    (0.297, 0.059, 0.109),
                    turn=(0, 0, -0.429 + i * 0.186),
                    paint="crest",
                    blend=0.034,
                )
            for i in range(8):
                m.mass(
                    (-2.736 - i * 0.044, tail_y - 0.156 + i * 0.027, 0.333 + i * 0.048),
                    (0.325, 0.056, 0.06),
                    turn=(0, 0.602, -0.089 - i * 0.067),
                    paint="crest" if i % 2 else "fin",
                    blend=0.02,
                )
    if not spino:
        for i in range(19):
            x = -2.061 + i * 0.146
            y = 1.456 + thick * (0.639 - 0.256 * (x + 0.057) ** 2) if x > -1.23 else 1.353 + (x + 2.13) * 0.396
            if x > 0.52:
                y += 0.163
            if y > 1.23 and (not raptor or x > -0.7):
                r = 0.05 + 0.028 * (i % 2)
                m.mass(
                    (x, y - 0.049, -0.097 if x < -1.14 else 0),
                    (0.104, r * 1.51, 0.062),
                    turn=(0, 0, -0.51),
                    blend=0.048,
                    paint="armor",
                )
    return m
