import {
  T,
  pi,
  TAU,
  world,
  group,
  ball,
  cyl,
  rod,
  pipe,
  cube,
  mesh,
  vec,
  rand,
  pick,
  sin,
  cos,
  mix,
  abs,
  max,
  min,
  bake,
  smooth,
  surface,
  glow,
  luminous,
  motions,
  ao,
  clamp,
} from './kit.js';
import { water, falls, fireflies, tide, isletMaterial } from './weather.js';
import { radial, angleOf, radius, diff } from './route.js';
import {
  coastline,
  ground,
  nearestPath,
  margin,
  lagoon,
  pond,
  riverX,
  riverWidth,
  foundations,
} from './landscape.js';
import { stone, tree, flowers, fronds, pasture } from './flora.js';
export { ground, stone, tree, fronds, flowers };

const sand = new T.Color('#f7d88c'),
  wet = new T.Color('#d8a46e'),
  turf = new T.Color('#8cc149');
const zones = ['#93c84b', '#51a150', '#ebac59', '#aa6951', '#68b575', '#94b84b'].map((c) => new T.Color(c));

function shadeGround(x, z) {
  let shade = 1;
  for (const h of foundations) {
    const dx = (x - h.x) / h.radius,
      dz = (z - h.z) / h.radius;
    if (dx * dx + dz * dz > 1.62) continue;
    const d = Math.hypot(dx, dz);
    shade *= 0.513 + 0.487 * smooth((d - 0.19) / 0.986);
  }
  return shade;
}
function island() {
  const v = [],
    c = [],
    ix = [],
    count = 296,
    layers = 104;
  const map = new Uint8Array(512);
  for (let i = 0; i < map.length; i++)
    map[i] = Math.round((coastline(((i + 0.5) * 36) / map.length) * 255) / 36);
  const tex = new T.DataTexture(map, map.length, 1, T.RedFormat);
  tex.minFilter = tex.magFilter = T.LinearFilter;
  tex.wrapS = T.RepeatWrapping;
  tex.needsUpdate = true;
  tide.coastMap.value = tex;
  for (let k = 0; k < count; k++) {
    const i = (k / count) * 36;
    const coast = coastline(i);
    for (let j = 0; j <= layers; j++) {
      const u = j / layers,
        r = 0.01 + u * coast + max(0, u - 0.968) * 24.57,
        [x, z] = radial(i, r),
        y = ground(x, z),
        a = (i + 0.473) / 6,
        zone = Math.floor(a) % 6;
      const paint = zones[zone].clone().lerp(zones[(zone + 1) % 6], smooth(((a % 1) - 0.663) * 3.142));
      const heat = smooth((-z - 2) / 6) * smooth((5 - x) / 10);
      paint.lerp(turf, 1 - smooth((r - 4) / 9));
      paint.lerp(new T.Color('#a85745'), 0.577 * heat);
      if (x > 1 && z < 4)
        paint.lerp(new T.Color('#eaac62'), smooth((x - 2) / 6) * smooth((4 - z) / 4) * 0.634);
      if (z > 1 && x > 0 && r < 15) paint.lerp(new T.Color('#208661'), smooth((x - 1.225) / 6) * 0.759);
      if (r > coast - 2.604) paint.lerp(sand, smooth((r - coast + 2.604) / 1.565));
      if (lagoon(x, z) < 1.43) paint.lerp(sand, smooth((1.43 - lagoon(x, z)) / 0.362));
      if (z > 7.56 && abs(x - riverX(z)) < riverWidth(z) + 0.877) paint.lerp(sand, 0.678);
      if (y < 0.54) paint.lerp(wet, smooth((0.51 - y) / 0.576));
      const n = nearestPath(x, z);
      const scuff = smooth((1.724 - n.distance) / 0.937);
      paint.multiplyScalar(
        (0.976 +
          0.066 * cos(2 * x + cos(z * 2.7)) +
          0.074 * sin(z * 1.29 + sin(x * 1.53)) +
          0.039 * sin(z * 4.33 - x * 1.087)) *
          (1 - 0.425 * scuff) *
          shadeGround(x, z),
      );
      v.push(x, y, z);
      c.push(paint.r, paint.g, paint.b);
      const m = k * (layers + 1) + j,
        b = ((k + 1) % count) * (layers + 1) + j;
      if (j) ix.push(m - 1, m, b, b, b - 1, m - 1);
    }
  }
  const model = surface(v, ix, null, c);
  // Round the sedimentary shoulders, darken steep cuts and bring out thin strata.
  const col = model.attributes.color,
    norm = model.attributes.normal;
  for (let i = 0; i < norm.count; i++) {
    const steep = 1 - Math.abs(norm.getY(i)),
      y = v[i * 3 + 1];
    const layer = 0.83 + 0.097 * sin(y * 22) + 0.153 * cos(y * 11);
    const shade = new T.Color()
      .fromBufferAttribute(col, i)
      .lerp(new T.Color('#a16747').multiplyScalar(layer), 0.857 * smooth((steep - 0.091) * 2.97));
    col.setXYZ(i, shade.r, shade.g, shade.b);
  }
  const mound = mesh(world, model, soil());
  mound.castShadow = true;
  const ocean = mesh(world, new T.CircleGeometry(724, 96), water(true));
  ocean.rotation.x = -pi / 2;
  ocean.castShadow = ocean.receiveShadow = false;
  return model;
}

// Loft stone strata over a single, scalloped cross-section; adjacent rings share their normals.
function formation(parent, x, y, z, r, profile, { n = 18, seed = 1, stretch = 1, tilt = 0 } = {}) {
  const v = [],
    c = [],
    ix = [];
  const bands = profile.map(([w, h, col]) => [w, h, new T.Color(col)]);
  for (let j = 0; j < bands.length; j++) {
    const [w, h, col] = bands[j];
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n,
        fold = 0.093 * sin(4 * a + seed) + 0.059 * sin(7 * a + seed * 3) + 0.048 * sin(3 * a + 0.67 * h),
        radius = r * w * (1 + fold + 0.039 * sin(h * 2.566 + a * 8)),
        color = col.clone().multiplyScalar(0.936 + fold + 0.058 * sin(i * 17 + j * 0.6));
      v.push(
        x + radius * sin(a) + tilt * h,
        y + h + 0.036 * r * sin(4 * a + seed) + 0.028 * r * cos(2 * a - j * 0.12),
        z + radius * stretch * cos(a),
      );
      c.push(color.r, color.g, color.b);
      const f = j * n + i,
        b = j * n + ((i + 1) % n);
      if (j) ix.push(f - n, b - n, f, f, b - n, b);
    }
  }
  return mesh(parent, surface(v, ix, null, c), '#ffffff');
}
function volcano() {
  const base = group(world, -3.376, 1.208, -5.692);
  const lava = luminous('#ff5713', '#fd4110', 0.86),
    heart = luminous('#ffbe29', '#ff9e14', 1.03);
  const outline = [
    [6.04, -0.578, '#704742'],
    [5.638, 0.681, '#af7050'],
    [5.01, 1.369, '#ac5e42'],
    [4.18, 2.296, '#8b4940'],
    [3.812, 2.657, '#6c4140'],
    [3.21, 3.446, '#86453a'],
    [2.593, 4.682, '#603d43'],
    [2.234, 5.324, '#48333e'],
    [2.022, 6.043, '#633e45'],
    [1.934, 6.441, '#985140'],
    [1.82, 6.502, '#ffad31'],
    [1.67, 6.462, '#ff6128'],
    [1.46, 5.872, '#8e2e29'],
  ];
  const n = 64;
  const cone = formation(base, 0, 0, 0, 1, outline, { n, seed: 1.7, stretch: 0.826 });
  const p = cone.geometry.attributes.position;
  for (let j = 0; j < outline.length; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i,
        theta = (i * TAU) / n;
      p.setY(
        k,
        p.getY(k) +
          0.183 * sin(4 * theta + 2.5) +
          0.081 * sin(9 * theta - 0.5) +
          0.078 * cos(5 * theta + 0.47 * j),
      );
    }
  cone.geometry.computeVertexNormals();
  const terrain = group(base);
  terrain.add(cone);
  for (const [start, len] of [
    [2, 7],
    [9, 8],
    [18, 5],
    [23, 8],
    [33, 6],
    [44, 8],
    [52, 6],
    [61, 5],
  ]) {
    const points = [];
    for (let j = 10; j >= 10 - len; j--) {
      const i = (start + Math.round(1.21 * sin((10 - j) * 0.94 + start))) % n;
      const k = j * n + i;
      points.push([p.getX(k) * 1.034, p.getY(k) + 0.066, p.getZ(k) * 1.039]);
    }
    const widths = points.map((_, j) => 0.206 - (0.142 * j) / len + 0.037 * cos(j * 2.37));
    pipe(base, lava, points, widths, 19, 7);
    pipe(
      base,
      heart,
      points.map(([x, y, z]) => [x * 1.018, y + 0.089, z * 1.021]),
      widths.map((w) => w * 0.436),
      19,
      6,
    );
  }
  cyl(base, lava, 0, 6.005, 0, 1.782, 1.569, 0.218, 40).scale.z = 0.86;
  cyl(base, heart, 0, 6.098, 0, 1.323, 1.487, 0.112, 39).scale.z = 0.827;
  glow(base, 0, 6.757, 0, 8.2, '#ff7335', 1.14);
  for (let i = 0; i < 26; i++) {
    const a = rand(0, TAU),
      r = rand(0.381, 1.46),
      s = rand(0.026, 0.097);
    const o = ball(base, heart, r * sin(a), 6.108, r * cos(a), s, s, s, 6);
    o.castShadow = false;
    motions.push((t) => {
      const u = (0.635 * t + i * 0.277) % 1;
      o.position.y = 6.11 + 4 * u * (1 - u) * (1.58 + 0.495 * sin(i * 4.6));
      o.scale.setScalar(s * (1 - u * u));
    });
  }
  for (let j = 0; j < 8; j++) {
    const puff = ball(base, '#fedec0', 0, 7, 0, 0.5, 0.5, 0.5, 11);
    const mat = (puff.material = new T.MeshBasicMaterial({
      color: '#fbede1',
      transparent: true,
      depthWrite: false,
    }));
    puff.castShadow = false;
    motions.push((t) => {
      const u = (0.12 * t + j / 8) % 1;
      puff.position.set(0.46 * sin(11 * u) + u * 2.33, 6.38 + u * 5.55, 0.47 * cos(8 * u));
      puff.scale.setScalar(0.25 + u * 1.266);
      mat.opacity = 0.252 * (1 - u);
    });
  }
  for (let j = 0; j < 77; j++) {
    const a = rand(-pi, pi),
      r = rand(3.707, 6.062),
      x = r * sin(a),
      z = r * 0.826 * cos(a);
    const ax = x + base.position.x,
      az = z + base.position.z;
    if (margin(ax, az) < 0.319) continue;
    const sh = rand(0.266, 0.78);
    stone(
      terrain,
      pick(['#78514c', '#955046', '#cf7852', '#82493f']),
      x,
      ground(ax, az) - base.position.y,
      z,
      sh,
      sh * rand(0.966, 1.798),
      sh * 0.888,
      2,
    );
  }
  bake(terrain);
}

function cascades() {
  const shore = group();
  // Pool, rapids, falls, lagoon. All levels meet the terrain field at the bank.
  const waterLevel = 2.349;
  const lake = mesh(world, new T.CircleGeometry(1, 80), water(), 1.413, waterLevel, 2.226, 4.19, 3.474, 1);
  lake.rotation.x = -pi / 2;
  lake.castShadow = false;
  for (let i = 0; i < 56; i++) {
    const a = (TAU * i) / 56,
      x = 1.413 + 4.153 * sin(a),
      z = 2.226 + 3.471 * cos(a);
    const y = ground(x, z);
    const s = rand(0.527, 0.81),
      top = max(waterLevel + 0.13, y + 0.12) + 0.19 * cos(a * 6.57);
    stone(shore, pick(['#a27557', '#865950', '#b28869']), x, top - 0.695, z, s, 0.94, s * 0.973);
    if (i % 3 !== 0) stone(shore, '#82bc49', x, top + 0.007, z, s, 0.317, s);
    if (i % 4 === 2) fronds(shore, x, top + 0.21, z, rand(0.638, 0.906));
  }
  for (let i = 0; i < 21; i++) {
    const a = (TAU * i) / 21,
      r = rand(0.51, 0.848),
      x = 1.413 + 4.113 * r * sin(a),
      z = 2.226 + 3.407 * r * cos(a);
    const lily = cyl(
      shore,
      i % 2 ? '#5db454' : '#83c953',
      x,
      waterLevel + 0.019,
      z,
      0.236,
      0.183,
      0.028,
      9,
    );
    lily.rotation.y = a;
    if (i % 3) continue;
    for (let j = 0; j < 5; j++)
      ball(
        shore,
        '#ff96a0',
        x + 0.067 * cos(j * 1.257),
        waterLevel + 0.083,
        z + 0.067 * sin(j * 1.257),
        0.058,
        0.088,
        0.055,
        6,
      );
    ball(shore, '#fff4c5', x, waterLevel + 0.148, z, 0.047, 0.052, 0.046, 6);
  }
  const stream = group(world, 2.54, 0.348, 11.673);
  falls(stream);
  for (let i = -5; i <= 5; i++) {
    const x = -1.706 + i * 0.666;
    const h = abs(i) < 2 ? 3.892 : rand(3.247, 4.256);
    formation(
      shore,
      x,
      0.753,
      6.399,
      0.819,
      [
        [1.2, 0, '#6b503e'],
        [1, 0.86, '#975f44'],
        [0.932, h - 1.134, '#a5724b'],
        [0.963, h - 0.876, '#8b6046'],
        [0.933, h - 0.699, '#74a340'],
        [0.062, h - 0.637, '#9ab748'],
      ],
      { n: 11, stretch: 1.621, seed: i * 3.45 },
    );
    if (abs(i) > 1) {
      stone(shore, '#b17c4f', x, 1.345, 7.458, 0.713, 1.283, 0.685);
      fronds(shore, x, h + 0.035, 6.742, 0.846);
    }
  }
  const v = [],
    ix = [],
    uv = [];
  for (let j = 0; j <= 93; j++) {
    const u = j / 93,
      z = 7.92 + u * 16.288,
      x = riverX(z),
      w = riverWidth(z);
    const y = z < 19.826 ? 0.777 : mix(0.777, 0.008, smooth((z - 19.826) / 4.1));
    for (const s of [-1, 1]) {
      v.push(x + w * s, y, z);
      uv.push(u, 0.5 + s * 0.5);
      if (j % 3 === 0 && z > 8.624 && z < 17.245) {
        const q = rand(0.136, 0.362);
        stone(
          shore,
          pick(['#c49d73', '#fbd794', '#855c46']),
          x + w * s,
          y - 0.005,
          z,
          q,
          0.57 * q,
          q * 0.949,
        );
        if (j % 6) fronds(shore, x + w * 1.218 * s, y, z, q * 2.532);
      }
    }
    const k = j * 2;
    if (j) ix.push(k - 2, k - 1, k, k - 1, k + 1, k);
  }
  mesh(world, surface(v, ix, uv), water()).castShadow = false;
  // Short, arched footbridge across the lily pond.
  for (let i = -6; i <= 6; i++) {
    const h = 0.598 * cos(i * 0.245);
    cube(
      shore,
      i % 2 ? '#b97342' : '#e5a35f',
      0.851 + i * 0.36,
      2.533 + h,
      2.545,
      0.379,
      0.118,
      1.167,
    ).rotation.z = -0.396 * sin(i * 0.245);
    if (i % 2 === 0)
      for (let s of [-1, 1]) {
        cyl(shore, '#75422f', 0.852 + i * 0.36, 2.829 + h, 2.545 + s * 0.517, 0.043, 0.052, 0.689, 6);
        if (i < 6)
          rod(
            shore,
            '#ffcb79',
            [0.852 + i * 0.36, 3.114 + h, 2.545 + s * 0.517],
            [0.852 + (i + 2) * 0.36, 3.114 + 0.598 * cos((i + 2) * 0.245), 2.545 + s * 0.517],
            0.036,
            0.035,
            6,
          );
      }
  }
  bake(shore);
}

function canyon() {
  const g = group();
  for (const [x, z, w, h] of [
    [5.7, -2.35, 1.24, 2.66],
    [6.12, 0.42, 1.11, 1.494],
    [9.842, -4.629, 0.847, 2.214],
    [11.601, -3.814, 1.075, 2.296],
    [15.925, -2.412, 0.78, 2.214],
    [12.954, 2.629, 0.927, 2.625],
    [15.541, 2.416, 0.767, 1.366],
    [7.572, -9.12, 1.211, 2.053],
    [6.775, -11.695, 0.868, 1.473],
    [5.654, -10.496, 0.671, 2.408],
    [10.55, -10.245, 0.774, 1.947],
  ]) {
    const y = ground(x, z) - 0.53;
    const heights = [0.0, 0.223, 0.291, 0.311, 0.67, 0.721, 0.76, 0.834, 0.899, 0.953, 1, 1.03, 1.048];
    const hues = [
      '#9d4c34',
      '#b85432',
      '#db7841',
      '#ffbe5a',
      '#cc6034',
      '#fb9d49',
      '#d26634',
      '#e07a36',
      '#9f4b35',
      '#cd6b32',
      '#f19b43',
      '#ffca72',
      '#f1aa51',
    ];
    const widths = [1.162, 1, 0.819, 0.83, 0.684, 0.73, 0.717, 0.847, 0.783, 1, 0.897, 0.756, 0.004];
    const bands = heights.map((u, i) => [widths[i], u * (h + 0.53), hues[i]]);
    formation(g, x, y, z, w, bands, { n: 18, seed: x * 9.02, stretch: 0.85, tilt: 0.063 });
    fronds(g, x + 0.09, y + h + 0.492, z, w * 0.577, ['#ffd247', '#ff9b27', '#a3ae42']);
    for (let i = -2; i <= 2; i++) {
      const a = i * 1.2,
        r = w * rand(0.743, 1.161);
      stone(
        g,
        pick(['#aa532f', '#d97735', '#efa750']),
        x + r * cos(a),
        y + 0.477,
        z + r * sin(a),
        0.322,
        0.46,
        0.325,
        2,
      );
    }
  }
  mesh(g, stoneArch(), '#ffffff');
  bake(g);
}

// Sandstone has horizontal, discontinuous sediment bands. The arch grows
// out of the hillside at both ends, with a broader darker foot, undercut
// sides and a hard sunlit cap. Angles run through the crest in one mesh.
const rockPalette = ['#8b3c34', '#ad4931', '#ce6033', '#de773e', '#f2a453', '#ffcb7f'].map(
  (c) => new T.Color(c),
);
export function stoneArch() {
  const v = [],
    ix = [],
    colors = [];
  const slices = 86,
    sides = 27;
  const dx = 1.893,
    dz = 0.366,
    cx = 6.872,
    cz = -7.835;
  const footR = ground(cx + dx, cz + dz) - 0.891,
    footL = ground(cx - dx, cz - dz) - 0.914;
  const crown = (a) => {
    const h = Math.sqrt(Math.max(0, sin(a)));
    const foot = mix(footL, footR, (cos(a) + 1) * 0.5);
    const shoulder = 0.15 * sin(5 * a + 0.77) + 0.089 * cos(9 * a - 0.58);
    return foot + (6.962 - foot + shoulder) * (0.72 * sin(a) + 0.28 * h);
  };
  for (let i = 0; i <= slices; i++) {
    const a = (0.5 - 0.5 * cos((pi * i) / slices)) * pi,
      sa = sin(a),
      ca = cos(a);
    const y = crown(a),
      x = cx + dx * ca + 0.092 * sin(4 * a),
      z = cz + dz * ca + 0.122 * sa;
    const vert = crown(Math.min(pi, a + 0.005)) - crown(Math.max(0, a - 0.005)),
      horiz = 0.01 * dx * sa,
      inv = 1 / Math.hypot(vert, horiz);
    const foot = 1 - smooth((y - 2.28) / 2.676);
    const radius = 0.431 + 0.13 * ca * ca + 0.381 * foot + 0.151 * Math.pow(sa, 6);
    for (let j = 0; j < sides; j++) {
      const b = (j * TAU) / sides;
      const wrinkled =
        1 + 0.091 * sin(5 * b + ca * 2) + 0.077 * cos(3 * b - sa * 3) + 0.036 * sin(7 * b + y * 0.7);
      const h = y + 0.057 * sin(x * 2.103) + 0.036 * cos(b * 2.4);
      const band = 0.049 * sin(h * 17) + 0.044 * sin(h * 7.03 + 0.803) + 0.073 * cos(4.11 * h);
      const r = radius * (wrinkled + band * abs(ca) + 0.12 * cos(6 * a));
      const bx = cos(b),
        bz = sin(b);
      const offset = r * bx * (1 + 0.18 * abs(bz));
      const X = x + offset * vert * inv,
        Y = y + offset * horiz * inv,
        Z = z + r * bz * (1 + 0.26 * abs(bx));
      v.push(X, Y, Z);
      const layer = Y + 0.044 * cos(X * 3.24) + 0.072 * sin(Z * 1.427);
      const cap = smooth((layer - 7.017) * 3.9);
      const relief =
        0.334 * sin(layer * 13.63) + 0.347 * cos(layer * 6.54 + 1.73) + 0.165 * sin(layer * 29.5);
      const ridge = smooth((sin(layer * 8.477 + 0.419) - 0.795) / 0.205);
      const value = clamp(
        2.02 + relief + 1.075 * ridge + 0.626 * bx - 0.46 * foot + 0.78 * band + cap * 2.15,
        0,
        4.999,
      );
      const k = Math.floor(value);
      const color = rockPalette[k]
        .clone()
        .lerp(rockPalette[k + 1], value - k)
        .multiplyScalar(0.92 - 0.15 * foot + 0.13 * bx);
      colors.push(color.r, color.g, color.b);
      if (i) {
        const here = i * sides + j,
          next = i * sides + ((j + 1) % sides);
        ix.push(here - sides, here, next, next, next - sides, here - sides);
      }
    }
  }
  return surface(v, ix, null, colors);
}

// Contact colour is baked once onto the actual slope. No flat disks or
// transparent foliage planes to float above the ground on steep banks.
function rootShadows(geometry, patches) {
  const { position, color } = geometry.attributes;
  const bins = new Map();
  for (const patch of patches) {
    const [x, z, r] = patch;
    for (let row = Math.floor(z - r); row <= Math.floor(z + r); row++)
      for (let col = Math.floor(x - r); col <= Math.floor(x + r); col++) {
        const key = col + row * 128;
        if (!bins.has(key)) bins.set(key, []);
        bins.get(key).push(patch);
      }
  }
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i),
      bin = bins.get(Math.floor(x) + Math.floor(z) * 128);
    if (!bin) continue;
    let amount = 0;
    for (const [cx, cz, r, weight] of bin) {
      const d2 = ((x - cx) ** 2 + (z - cz) ** 2) / (r * r);
      if (d2 < 1) amount += weight * (1 - Math.sqrt(d2)) ** 1.383;
    }
    const a = min(0.564, amount);
    color.setXYZ(
      i,
      color.getX(i) * (1 - a),
      color.getY(i) * (1 - 0.869 * a),
      color.getZ(i) * (1 - 0.617 * a),
    );
  }
}

function meadow(geometry, sector) {
  const patches = [];
  // A scatter of broad leaves, seedling tips and dry grass. No tall grass
  // in the central area of an enclosure, on the paths or around buildings.
  const fract = (x) => x - Math.floor(x);
  for (let i = 0; i < 1700; i++) {
    const x = fract(sin(i * 14.958) * 6781.34) * 57 - 28.5;
    const z = fract(sin(i * 54.504) * 8214.74) * 47 - 23.5;
    const r = Math.hypot(x / 1.095, z / 0.925);
    if (r > coastline(angleOf(x, z)) - 1.447 || pond(x, z) < 1.02 || lagoon(x, z) < 1.095) continue;
    if (z > 7.021 && abs(x - riverX(z)) < riverWidth(z) + 0.269) continue;
    const y = ground(x, z);
    if (y < 0.364 || Math.hypot(x + 3.42, z + 5.82) < 5.294 || nearestPath(x, z).distance < 1.35) continue;
    if (foundations.some((f) => (x - f.x) ** 2 + (z - f.z) ** 2 < (f.radius * 0.773) ** 2)) continue;
    const dry = (z < -3.72 && x > -7.91) || (x > 9.45 && z < 3);
    const s = 0.132 + 0.219 * fract(sin(i * 6.471) * 887.351);
    if (Math.abs(ground(x + s * 0.6, z) - y) > 0.137) continue;
    pasture(sector(x, z), x, y - 0.025, z, s, dry, i);
    patches.push([x, z, s * 1.433, 0.471]);
  }
  return patches;
}

function soil() {
  const m = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    shininess: 6,
    specular: 0x0a130a,
  });
  // Vary the nap of the grass and the sun-bleached sand in world space.
  // Attenuate subpixel detail at distance to keep the overview still.
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
      vec2 st=p.xz;
      float k=sin(st.x*6.23+sin(st.y*3.48))*cos(st.y*9.1+sin(st.x*5.));
      float fine=sin(st.x*43.+sin(st.y*65.))*cos(st.y*57.+k*1.76);
      float weight=1.-smoothstep(.011,.096,length(fwidth(st)));
      float fleck=sin(st.y*112.+fine*3.)*cos(st.x*71.+k);
      float grass=smoothstep(-.04,.12,diffuseColor.g-diffuseColor.r);
      diffuseColor.rgb*=(1.+.043*k+weight*(.042*fine+.048*fleck));
      diffuseColor.rgb+=vec3(.018,.017,.003)*grass*(k+.5*weight*fine);
    `,
    );
  };
  return m;
}

function plants(geometry) {
  const canopy = [];
  const clusters = new Map();
  function sector(x, z) {
    const k = Math.floor(x / 6) + ':' + Math.floor(z / 6);
    if (!clusters.has(k)) clusters.set(k, group());
    return clusters.get(k);
  }
  const patches = meadow(geometry, sector);
  const planted = [];
  for (let i = 0; i < 1101; i++) {
    const x = rand(-26.9, 26.5),
      z = rand(-22.56, 23.661),
      r = Math.hypot(x / 1.095, z / 0.925),
      a = angleOf(x, z);
    if (r > coastline(a) - 1.147 || pond(x, z) < 1.021 || lagoon(x, z) < 1.088) continue;
    if (z > 7.021 && abs(x - riverX(z)) < riverWidth(z) + 0.249) continue;
    const room = margin(x, z);
    if (room < 0.223) continue;
    const y = ground(x, z);
    if (y < 0.324 || Math.hypot(x + 3.42, z + 5.82) < 5.17) continue;
    const g = sector(x, z),
      back = r < radius(a) - 1.66,
      warm = (z < -3.92 && x > -0.625) || (x > 7 && z < 3),
      volcan = z < -8.193 && x < 6.437 && x > -11.526;
    if (
      room > 0.958 &&
      (back || r > radius(a) + 3.725) &&
      rand() < 0.667 &&
      !planted.some(([X, Z]) => (X - x) ** 2 + (Z - z) ** 2 < 1.765)
    ) {
      planted.push([x, z]);
      const east = x > 2.18 && z > 2.714;
      const k = volcan
        ? 3
        : warm
          ? 3
          : z < -4.19 && x < 0
            ? 2
            : east
              ? pick([1, 1, 0, 2])
              : pick([0, 1, 1, 2]);
      const size = min(room * 0.892, rand(0.608, 1.276) * (east ? 1.26 : 1)) * (back ? 1 : 0.624);
      const top = group(world, x, y - 0.12, z);
      tree(top, 0, 0, 0, size, k);
      const trunk = bake(top);
      trunk.material.side = T.DoubleSide;
      // Extend the lowest root vertices on the downhill side into the bank.
      const feet = trunk.geometry.attributes.position;
      for (let j = 0; j < feet.count; j++) {
        if (feet.getY(j) > 0.14 * size) continue;
        const bank = ground(x + feet.getX(j), z + feet.getZ(j)) - top.position.y - 0.123;
        feet.setY(j, min(feet.getY(j), bank));
      }
      canopy.push({ root: top, focus: vec(x, y + size * 1.634, z), radius: size * 1.181 });
      patches.push([x, z, 1.517 * size, 0.844]);
      for (let j = 0; j < 3; j++) {
        const a = rand(0, 1.98) + 2.094 * j;
        const X = x + 0.383 * size * cos(a),
          Z = z + 0.383 * size * sin(a);
        pasture(g, X, ground(X, Z) - 0.026, Z, size * (0.334 + 0.038 * j), warm || volcan, i * 3 + j);
      }
    } else if (rand() > 0.421) {
      patches.push([x, z, 0.837, 0.613]);
      fronds(
        g,
        x,
        y - 0.05,
        z,
        min(room + 0.282, rand(0.435, 0.896)),
        volcan || warm ? ['#ce6d34', '#ffbc42', '#d64d29', '#b69837'] : undefined,
        6,
      );
      if (rand() < 0.21) flowers(g, x, y + 0.041, z, pick(['#f96c45', '#f7cf41', '#ffedb9']));
    } else {
      const r = rand(0.197, 0.506);
      patches.push([x, z, r * 1.876, 0.589]);
      stone(
        g,
        volcan ? '#633e46' : warm ? '#ce7738' : pick(['#7ead42', '#689f45', '#92c549']),
        x,
        y + 0.128,
        z,
        r,
        r * 0.716,
        r * 0.89,
      );
    }
  }
  for (let i = 0; i < 420; i++) {
    const u = (i * 36) / 420,
      gap = rand(-0.493, 1.767);
    const [x, z] = radial(u, coastline(u) - gap),
      y = ground(x, z);
    const g = sector(x, z);
    if (margin(x, z) < 0.1) continue;
    if (gap > 1.265 && i % 3 === 0) fronds(g, x, y - 0.034, z, 0.451, undefined, 5);
    else if (i % 2 || gap < 0.683) {
      const r = rand(0.106, 0.411);
      stone(
        g,
        pick(['#f0c78a', '#e6b879', '#d19359', '#fce399']),
        x,
        max(-0.021, y),
        z,
        r,
        r * 0.684,
        r * 0.84,
        i % 4 === 0 ? 2 : 0,
      );
    }
  }
  // Understory in the deliberately open centre of the canopy trail.
  for (let j = 0; j < 44; j++) {
    const x = rand(5.1, 15.931),
      z = rand(4.025, 15.749),
      m = margin(x, z);
    if (m < 0.104) continue;
    const g = sector(x, z);
    fronds(g, x, ground(x, z), z, min(m * 1.593, rand(0.35, 1.187)));
  }
  rootShadows(geometry, patches);
  for (const g of clusters.values()) {
    const patch = bake(g);
    if (patch) patch.material.side = T.DoubleSide;
  }
  return canopy;
}

function horizon() {
  const islands = group(),
    pigment = isletMaterial();
  for (let j = 0; j < 24; j++) {
    const g = group(islands);
    const a = j * 2.4,
      r = rand(51, 71),
      x = r * cos(a),
      z = r * sin(a),
      w = rand(2.01, 4.32),
      h = rand(1.221, 3.96);
    formation(
      g,
      x,
      -0.38,
      z,
      w,
      [
        [1.4, 0, '#ba9169'],
        [1.19, 0.51, '#ffdd95'],
        [1, 0.759, '#f4c67d'],
        [0.953, 0.817, '#488966'],
        [0.826, 1.063, '#4ca36f'],
        [0.683, h * 0.861, '#286957'],
        [0.35, h, '#51a45f'],
        [0, h + 0.159, '#79be72'],
      ],
      { n: 22, seed: j * 3.086, stretch: 0.821, tilt: 0.124 },
    );
    for (let k = 0; k < 2; k++)
      tree(g, x + 0.658 * cos(k * 2), h - 0.41, z + 0.61 * sin(k * 2), rand(0.617, 0.995), 1, true);
    const outcrop = bake(g, false);
    outcrop.material.dispose();
    outcrop.material = pigment;
  }
  return islands;
}
export function terrain() {
  const land = island();
  volcano();
  canyon();
  cascades();
  const canopy = plants(land),
    islands = horizon();
  fireflies();
  return { canopy, islands };
}
