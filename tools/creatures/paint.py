"""Paint follows the animal's curving spine rather than a horizontal world plane."""

import numpy as np
from sculpt import sat, smooth, tint, color


def skin(m, pts, norm, labels):
    x, y, z = pts.T
    z = np.abs(z)
    base, dark, light, accent, gold = m.palette
    # Coordinate in cross section, relative to the local midline.
    axis, height, depth = m.spine
    centre = np.interp(x, axis, height)
    radius = np.interp(x, axis, depth)
    dy = (y - centre) / radius
    name = m.name
    is_sea = m.rig["style"] == "sea"
    noise = (np.sin(x * 12 + y * 7) * np.sin(y * 16 - z * 4) + 0.62 * np.sin(x * 29 - z * 8 + y * 12)) * 0.5
    wave = np.sin(x * 6.8 + y * 2.7 + z * 2.1) + np.cos(x * 10.2 - y * 0.7 + z)
    legs = 1 - smooth(0.45, 1.05, y)
    if is_sea or name == "wing":
        legs = np.zeros_like(x)
    upper = smooth(-0.2, 1.05, dy + noise * 0.038 + wave * 0.043)
    skin = tint(base, dark, 0.42 * upper)
    # Tapered, sometimes bifurcated dorsal bands, with a lighter edge.
    width = 5.1 if name in ("rex", "carno", "raptor") else 3.65
    stripes = x * width + np.sin(3 * dy + 1.3 + x) * 0.34 + 0.19 * dy + 0.13 * noise
    intensity = np.cos(stripes * 2) + 0.19 * np.cos(stripes * 4 + 1.7)
    stripe = smooth(0.084, 0.51, intensity - (0.63 - (dy - 0.22) * 0.9)) + smooth(0.84, 0.93, dy)
    strength = smooth(-0.22, 0.39, dy + 0.155 * wave) * (1 - smooth(0.68, 1.24, x))
    if name == "raptor":
        stripe += smooth(0.22, 0.02, abs(dy - 0.05))
        strength = smooth(-0.45, -0.1, dy)
    skin = tint(skin, dark, strength * sat(stripe) * (0.7 if not is_sea else 0.46))
    # Ventral stripe fades where leg joins the belly, maintaining the haunch's colour.
    belly = smooth(-0.21, -0.36, dy + noise * 0.012 + wave * 0.028 + np.maximum(0, norm[:, 1]) * 0.25)
    belly *= 1 - smooth(0.14, 0.42, z) * smooth(-0.32, -0.81, dy) * (1 if not is_sea else 0.12)
    belly *= 1 - legs * 0.95
    skin = tint(skin, light, belly)
    # A diffuse golden sideband beneath the lacquered spots in the real-time material.
    skin = tint(
        skin,
        gold,
        smooth(0.32, 0.05, abs(dy - 0.205 - 0.126 * wave)) * 0.132 * smooth(1.3, 0.95, x) * (1 - legs),
    )
    if m.rig["eyes"]:
        ex, ey, ez, r, *_ = m.rig["eyes"]
        mask = (x - ex + 0.085) ** 2 / (r * 2.05) ** 2 + (y - ey - 0.12 * (x - ex)) ** 2 / (1.45 * r) ** 2
        skin = tint(skin, dark, smooth(1.26, 0.7, mask) * smooth(0.0, 0.6 * ez, z) * 0.86)
        cheeks = np.sqrt(((x - ex - 0.055) * 0.76) ** 2 + (y - ey + r * 1.36) ** 2)
        skin = tint(skin, accent, smooth(r * 0.96, r * 0.32, cheeks) * 0.48)
        for k in range(3):
            dot = np.sqrt((x - ex + 0.11 + k * 0.09) ** 2 + (y - ey + 0.16 - 0.04 * (k % 2)) ** 2)
            skin = tint(skin, gold, smooth(0.05, 0.009, dot) * 0.89)
    if name in ("carno", "rex"):
        skin = tint(skin, dark, smooth(0.11, -0.025, abs(dy - 0.72)) * 0.25)
    if name == "ichthy":
        skin = tint(
            skin, light, smooth(0.09, 0.02, abs(dy - 0.1)) * smooth(-2.35, -1.3, x) * smooth(1.1, 0.42, x)
        )
    if name == "long":
        skin = tint(
            skin, light, smooth(0.86, 1.2, x) * smooth(1.98, 2.32, y) * smooth(0.1, 0.83, norm[:, 0]) * 0.93
        )
    if name == "raptor":
        skin = tint(skin, accent, smooth(0.45, 0.6, dy) * smooth(1.05, 1.46, x) * 0.38)
    feet = tint(base, dark, 0.29 + 0.56 * smooth(0.57, 0.16, y))
    skin = tint(skin, feet, legs)
    for i, key in enumerate(m.swatches):
        if key == "body":
            continue
        at = labels == i
        if not np.any(at):
            continue
        if key == "crest":
            pigment = tint(accent, gold, 0.92 * smooth(0.22, 0.95, norm[:, 1] + 0.3 * noise))
            if name == "spino":
                ff = (y - 1.95 + 0.18 * x * x) / (1.32 - 0.23 * x * x)
                scallop = np.sin((x - 0.18 * y) * 36)
                pigment = tint(accent, gold, smooth(0.2, 0.65, ff + 0.07 * scallop))
                pigment = tint(pigment, dark, smooth(0.82, 0.94, ff + 0.038 * np.sin(14 * x)))
                pigment *= 1 + 0.095 * scallop[:, None]
            if name == "para":
                pigment = tint(accent, gold, smooth(0.53, -0.16, x))
            if name == "stego":
                pigment = tint(accent, gold, smooth(1.23, 1.82, dy + noise * 0.12))
                pigment = tint(pigment, dark, smooth(1.69, 2.1, dy) * 0.23)
            if name == "horn":
                frill = np.sqrt((y - 1.84) ** 2 + z * z)
                pigment = tint(dark, accent, smooth(0.36, 0.67, frill))
                pigment = tint(pigment, gold, smooth(0.7, 0.795, frill))
                pigment = tint(pigment, dark, smooth(0.806, 0.87, frill))
            if name == "wing":
                pigment = tint(accent, gold, smooth(0.32, 2.65, z + 0.21 * noise))
                pigment = tint(pigment, dark, smooth(2.24, 2.47, z + 0.18 * np.cos(11 * x)))
            skin[at] = pigment[at]
        elif key == "horn":
            skin[at] = tint("c58c55", "fff1c1", smooth(-0.41, 0.56, norm[:, 1]) * 0.52 + 0.43)[at]
        elif key == "armor":
            skin[at] = tint(dark, accent, smooth(-0.21, 0.97, norm[:, 1] + 0.25 * noise))[at]
        elif key == "beak":
            skin[at] = tint("a75431", "ffb139", smooth(-0.79, 0.66, norm[:, 1]))[at]
        elif key == "brow":
            skin[at] = tint(base, dark, 0.38)
        elif key == "fin":
            skin[at] = tint(dark, base, smooth(0.12, 0.89, norm[:, 1]))[at]
        elif key == "toe":
            skin[at] = tint("ac794e", "ffeabb", smooth(-0.55, 0.6, norm[:, 1]))[at]
        elif key == "chin":
            skin[at] = color(light)
        elif key == "jaw":
            skin[at] = tint(light, base, smooth(-0.59, 0.46, norm[:, 1]) * 0.72)[at]
        elif key == "socket":
            skin[at] = color("392530")
        elif key == "mouth":
            skin[at] = tint("3b1d29", "983c43", smooth(0.12, 0.81, norm[:, 1]))[at]
        elif key == "tongue":
            skin[at] = color("e56e5a")
        else:
            skin[at] = color(key)
    return skin * (1 + noise[:, None] * 0.028)
