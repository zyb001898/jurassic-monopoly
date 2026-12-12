"""The fern valley, with three different gaits and six head / tail profiles."""

from math import sin, cos, sqrt, pi
import numpy as np
from scipy.interpolate import PchipInterpolator
from sculpt import Clay
from theropods import hindleg

PAINT = {
    "long": ("5dc7a0", "19776c", "fff1bd", "f19346", "ffdb6e"),
    "horn": ("5b99c1", "353f75", "ffe1b2", "df7154", "ffcb67"),
    "para": ("e5ad45", "88513f", "fff3c1", "d13d28", "ffd446"),
    "stego": ("81ba54", "297263", "ffed9b", "e8542c", "ffd855"),
    "pachy": ("9182c8", "543267", "ffdfb8", "ff8254", "ffd072"),
    "anky": ("cc8f4b", "653e4a", "ffdfa0", "bd5947", "ffce76"),
}


def curve(m, points, **kw):
    last = len(points) - 1
    m.sweep(PchipInterpolator(np.arange(last + 1), points)(np.linspace(0, last, 3 * last + 1)), **kw)


def pillar(m, side, fore, scale, height):
    k = 1 if fore else -1
    d = scale
    x = k * 0.653
    z = (0.42 if fore else 0.455) * side
    stride = (0.13 if fore else -0.134) * side
    a = x + stride * 0.52
    b = x + stride
    m.mass(
        (x, height - 0.131, z), (0.36 * d, 0.524 * d, 0.321 * d), turn=(side * 0.069, 0, 0.185 * k), blend=0.136
    )
    m.sweep(
        [
            (x, height, z, 0.313 * d),
            (a - 0.116 * k, height * 0.583, z * 1.085, 0.238 * d),
            (b, 0.278, z * 1.068, 0.196 * d),
            (b + 0.036, 0.19 * d, z * 1.077, 0.212 * d),
        ],
        blend=0.123,
        scale=(1.0, 1, 0.93),
    )
    m.mass((b + 0.069, 0.126 * d, z * 1.077), (0.258 * d, 0.158 * d, 0.241 * d), power=2.35, blend=0.079)
    for j in (-1, 0, 1):
        m.mass(
            (b + (0.29 - 0.029 * abs(j)) * d, 0.076 * d, z * 1.077 + 0.125 * j * d),
            (0.096 * d, 0.086 * d, 0.074 * d),
            turn=(0, -0.33 * j, 0),
            blend=0.021,
            paint="toe",
        )


def face(m, at, R, length, *, turn=0.0, beak=False, hue="d09041", nose=1.0):
    x, y, z = at

    def p(u, v, w):
        return (x + R * (cos(turn) * u - sin(turn) * v), y + R * (cos(turn) * v + sin(turn) * u), z + w * R)

    def q(a, b, c):
        return a * R, b * R, c * R

    def e(loc, rad, **kw):
        m.mass(p(*loc), q(*rad), turn=(0, 0, turn), **kw)

    e((0, 0, 0), (1.085, 1, 0.952), blend=0.186, power=2.066)
    e(
        (0.666 * length, -0.195, 0),
        (0.806 * length, 0.626, 0.828 * nose),
        blend=0.128,
        squeeze=(-0.08, 0, -0.125),
    )
    if beak:
        e((1.234 * length, -0.338, 0), (0.37 * length, 0.389, 0.727 * nose), paint="beak", blend=0.047)
    e((0.769 * length, -0.57, 0), (0.622 * length, 0.331, 0.706 * nose), paint="jaw", blend=0.06)
    for s in (-1, 1):
        # Corners of the lips curve gently upwards at the cheek.
        lip = [
            (*p(0.633 * length, -0.354, 0.723 * s * nose), 0.058 * R),
            (*p(0.892 * length, -0.475, 0.667 * s * nose), 0.058 * R),
            (*p(1.142 * length, -0.486, 0.576 * s * nose), 0.064 * R),
            (*p(1.355 * length, -0.47, 0.242 * s * nose), 0.061 * R),
            (*p(1.396 * length, -0.446, 0), 0.055 * R),
        ]
        m.sweep(lip, blend=0.009, paint="mouth", carve=True)
    m.eye(*p(0.319, 0.189, 0.877), R * 0.322, hue=hue, brow=False)
    m.nostrils(*p(1.203 * length, 0.02, 0.548 * nose), R * 0.093, yaw=0.656)


def horn(m):
    m.rig.update(pivot=[0.854, 1.373, 0])
    m.mass((0.92, 1.359, 0), (0.584, 0.516, 0.568), blend=0.19)
    # Swept, scalloped frill with raised contrasting borders and tiny epoccipitals.
    m.mass((1.114, 1.727, 0), (0.192, 0.93, 1.01), turn=(0, 0, 0.381), paint="crest", blend=0.163)
    for s in (-1, 1):
        for i in range(8):
            a = (i + 0.5) * pi / 10.4
            x = 1.114 - 0.292 * cos(a)
            y = 1.749 + 0.803 * cos(a)
            z = s * 0.927 * sin(a)
            m.mass((x, y, z), (0.125, 0.161, 0.163), turn=(0, 0, 0.371), paint="crest", blend=0.039)
            m.sweep(
                [
                    (x, y + 0.052 * cos(a), z + 0.061 * s * sin(a), 0.086),
                    (x - 0.068, y + 0.245 * cos(a), z + 0.236 * s * sin(a), 0.012),
                ],
                paint="horn",
                blend=0.026,
            )
        for i in range(3):
            m.mass(
                (1.24 + 0.061 * i, 1.916 - 0.14 * i, s * (0.47 + 0.106 * i)),
                (0.086, 0.158, 0.094),
                turn=(s * -0.46, 0, 0.425),
                paint="ffce71",
                blend=0.018,
            )
    face(m, (1.676, 1.428, 0), 0.589, 1.26, turn=-0.219, beak=True, hue="e09836")
    for s in (-1, 1):
        m.sweep(
            [
                (1.694, 1.781, s * 0.311, 0.173),
                (1.835, 2.024, s * 0.411, 0.132),
                (2.031, 2.251, s * 0.53, 0.085),
                (2.205, 2.414, s * 0.573, 0.047),
                (2.354, 2.521, s * 0.572, 0.012),
            ],
            paint="horn",
            blend=0.059,
        )
        m.sweep(
            [(1.743, 1.326, s * 0.396, 0.134), (1.71, 1.19, s * 0.623, 0.063), (1.561, 1.112, s * 0.713, 0.01)],
            paint="horn",
            blend=0.053,
        )
    m.sweep(
        [(2.383, 1.412, 0, 0.158), (2.479, 1.615, 0, 0.099), (2.486, 1.809, 0, 0.013)],
        paint="horn",
        blend=0.052,
    )


def longneck(m):
    m.rig.update(pivot=[1.15, 1.902, 0])
    curve(
        m,
        [
            (0.499, 1.418, 0, 0.557),
            (0.931, 1.594, 0, 0.49),
            (1.254, 1.889, 0.009, 0.373),
            (1.416, 2.235, 0.019, 0.304),
            (1.458, 2.695, 0.037, 0.254),
            (1.48, 3.186, 0.007, 0.227),
            (1.62, 3.459, 0, 0.241),
            (1.777, 3.498, 0, 0.251),
        ],
        scale=(1, 1, 0.94),
        blend=0.044,
    )
    face(m, (1.849, 3.548, 0), 0.43, 1.36, turn=-0.081, hue="69422e")
    for i in range(7):
        x = 1.089 + 0.041 * i
        y = 2.278 + i * 0.155
        m.sweep(
            [(x + 0.116, y, 0, 0.065), (x - 0.078, y + 0.124, 0, 0.022)],
            scale=(1, 1, 0.74),
            paint="crest",
            blend=0.036,
        )
    for i in range(11):
        x = -1.73 + 0.213 * i
        y = 1.333 + 0.806 * sqrt(max(0.06, 1 - ((x + 0.127) / 1.447) ** 2))
        if x < -1.32:
            y = 1.743 + 0.162 * (x + 1.39)
        m.mass((x, y, 0), (0.119, 0.138, 0.081), turn=(0, 0, -0.426), paint="crest", blend=0.037)


def plating(m, tank):
    m.rig.update(pivot=[1.003, 1.196 if tank else 1.114, 0])
    m.mass((1.025, 1.142, 0), (0.574, 0.474, 0.513 if tank else 0.399), blend=0.215, turn=(0, 0, -0.245))
    face(
        m,
        (1.489, 1.091 if tank else 0.987, 0),
        0.474 if tank else 0.381,
        1.303,
        turn=-0.187,
        beak=True,
        hue="54aead" if tank else "ac5727",
    )
    if tank:
        m.mass((-2.591, 0.754, 0.242), (0.465, 0.308, 0.479), power=2.3, paint="armor", blend=0.12)
        for s in (-1, 1):
            m.mass((-2.662, 0.861, 0.241 + 0.224 * s), (0.294, 0.246, 0.289), paint="crest", blend=0.104)
            for i in range(2):
                m.sweep(
                    [
                        (1.341, 1.336 - i * 0.316, 0.289 * s, 0.144),
                        (1.086 - i * 0.044, 1.567 - i * 0.628, 0.56 * s, 0.021),
                    ],
                    blend=0.062,
                    paint="horn",
                )
        for i in range(-4, 5):
            x = i * 0.28 - 0.121
            for j in range(-2, 3):
                z = j * 0.281
                k = 1 - (x + 0.111) ** 2 / 1.68**2 - (z / 0.915) ** 2
                if k < 0.22:
                    continue
                y = 1.127 + 0.695 * sqrt(k)
                m.mass(
                    (x, y - 0.054, z),
                    (0.207, 0.151, 0.204),
                    turn=(0.22 * j, 0, 0.12 * i),
                    paint="armor",
                    power=2.51,
                    blend=0.032,
                )
        for s in (-1, 1):
            for i in range(10):
                x = -1.386 + 0.266 * i
                z = 0.733 - 0.221 * x * x
                y = 1.245 + 0.141 * cos(x * 2.05)
                m.sweep(
                    [
                        (x, y, s * z, 0.151),
                        (x - 0.207, y + 0.123, s * (z + 0.32), 0.065),
                        (x - 0.31, y + 0.171, s * (z + 0.432), 0.018),
                    ],
                    paint="horn",
                    blend=0.029,
                )
        for i in range(4):
            m.mass(
                (-1.259 - i * 0.293, 1.248 - 0.114 * i, 0), (0.216, 0.186, 0.231), paint="armor", blend=0.061
            )
    else:
        # Staggered diamond-like osteoderms, broadest above the hips.
        for i in range(14):
            x = -2.143 + i * 0.246
            h = (
                1.265 + 0.815 * sqrt(max(0.02, 1 - ((x + 0.15) / 1.42) ** 2)) - 0.112 * x
                if x > -1.53
                else 1.15 + 0.39 * (x + 2.16)
            )
            k = 0.36 + 0.64 * np.exp(-0.847 * (x + 0.269) ** 2)
            dx = 0.246 * k
            lean = 0.278 * k * x
            s = 1 if i % 2 else -1
            coords = [
                (x - dx * 0.796, h - 0.178),
                (x - dx, h + 0.373 * k),
                (x + lean - dx * 0.441, h + 0.767 * k),
                (x + lean + dx * 0.096, h + 0.917 * k),
                (x + dx * 0.8, h + 0.478 * k),
                (x + dx * 0.616, h - 0.159),
            ]
            m.shell(coords, 0.047 * k + 0.023, offset=0.118 * s, tilt=s * 0.226, blend=0.031, paint="crest")
        for s in (-1, 1):
            for i in range(2):
                x = -2.16 - i * 0.42
                z = 0.086 + i * 0.133
                m.sweep(
                    [
                        (x, 0.827, z, 0.113),
                        (x - 0.32, 0.968, z + s * 0.426, 0.06),
                        (x - 0.655, 1.124, z + s * 0.926, 0.01),
                    ],
                    paint="horn",
                    blend=0.043,
                )


def high_crested(m, name):
    para = name == "para"
    m.rig.update(pivot=[0.816, 1.902, 0])
    y = 2.558 if para else 2.297
    m.sweep(
        [(0.423, 1.58, 0, 0.493), (0.791, 1.849, 0, 0.431), (0.948, 2.142, 0, 0.357), (1.159, y, 0, 0.335)],
        blend=0.126,
    )
    if para:
        m.sweep(
            [
                (1.39, 2.766, 0, 0.166),
                (1.036, 2.994, 0, 0.171),
                (0.497, 3.199, 0, 0.141),
                (0.066, 3.269, 0, 0.126),
                (-0.184, 3.211, 0, 0.096),
            ],
            paint="crest",
            blend=0.05,
        )
        m.sweep(
            [
                (1.21, 2.879, 0, 0.104),
                (0.865, 2.879, 0, 0.096),
                (0.299, 3.096, 0, 0.091),
                (-0.082, 3.163, 0, 0.073),
            ],
            paint="armor",
            blend=0.046,
        )
    face(
        m,
        (1.246, y, 0),
        0.471 if para else 0.485,
        1.52 if para else 1.148,
        turn=-0.288 if para else -0.127,
        hue="74472b",
        beak=para,
        nose=1.1 if para else 0.933,
    )
    if not para:
        m.mass((1.197, 2.673, 0), (0.483, 0.475, 0.486), paint="crest", blend=0.055)
        for i in range(-5, 6):
            a = i * 0.396
            x = 1.146 - 0.526 * cos(a)
            z = 0.448 * sin(a)
            m.sweep(
                [(x, 2.608, z, 0.135), (x - 0.189 * cos(a), 2.591 + 0.055 * abs(sin(a)), z * 1.438, 0.049)],
                paint="horn",
                blend=0.044,
            )
        for s in (-1, 1):
            m.mass((0.977, 2.365, 0.399 * s), (0.166, 0.169, 0.148), paint="armor", blend=0.036)
    for s in (-1, 1):
        hindleg(m, s, s * 0.199, 0.978 if para else 0.841)
        m.sweep(
            [
                (0.431, 1.629, 0.326 * s, 0.174),
                (0.624, 1.347, 0.417 * s, 0.123),
                (0.916, 1.336, 0.393 * s, 0.096),
                (0.994, 1.147, 0.408 * s, 0.077),
            ],
            blend=0.069,
        )
        for i in range(-1, 2):
            m.mass(
                (1.022, 1.086, 0.408 * s + i * 0.052),
                (0.039, 0.099, 0.029),
                turn=(0, 0, 0.252),
                paint="toe",
                blend=0.041,
            )


def herbivore(name, grid):
    long = name == "long"
    bulky = name in ("anky", "horn", "stego")
    high = name in ("pachy", "para")
    height = 1.477 if high else 1.173 if name == "anky" else 1.34
    deep = 0.749 if bulky else 0.651 if high else 0.79
    tail = 0.823 if bulky else 1.243
    end = {"long": 3.58, "para": 2.387, "pachy": 2.242, "horn": 1.316, "anky": 1.023, "stego": 0.96}[name]
    spine = [
        (-3.65, tail, 0.112),
        (-2.61, tail, 0.153),
        (-1.989, tail + 0.112, 0.23),
        (-1.211, height - 0.05, 0.46),
        (-0.338, height, deep),
        (0.434, height, deep * 0.933),
        (0.841, height + 0.026, 0.555),
        (1.386, end, 0.46),
        (2.746, end - 0.156, 0.341),
    ]
    m = Clay(name, PAINT[name], spine, grid=grid, bounds=((-4.17, -0.265, -1.61), (3.322, 4.414, 1.73)))
    m.rig.update(tail=[-1.16, height, 0])
    m.mass(
        (-0.127, height, 0),
        (1.064 if high else 1.389, deep, 0.548 if high else 0.827 if bulky else 0.716),
        turn=(0, 0, 0.169 if high else -0.069),
        blend=0.237,
        power=2.133,
        squeeze=(-0.094, 0, -0.131),
    )
    if not high:
        for side in (-1, 1):
            for fore in (False, True):
                pillar(m, side, fore, 1.17 if long else 1.115 if bulky else 1, height)
    points = [
        (-0.721, height, 0, 0.544),
        (-1.162, height - 0.058, 0, 0.456),
        (-1.74, tail + 0.211, -0.084, 0.316),
        (-2.193, tail, 0.047, 0.209),
        (-2.626, tail - 0.036, 0.237, 0.133),
    ]
    if long:
        points += [(-3.14, 1.31, 0.488, 0.093), (-3.557, 1.562, 0.606, 0.064), (-3.843, 1.959, 0.457, 0.04)]
    elif name != "anky":
        points += [(-2.915, tail + 0.073, 0.481, 0.087), (-3.069, tail + 0.196, 0.68, 0.033)]
    curve(m, points, scale=(1.0, 1.0, 0.944), blend=0.038)
    if name == "horn":
        horn(m)
    elif long:
        longneck(m)
    elif high:
        high_crested(m, name)
    else:
        plating(m, name == "anky")
    return m
