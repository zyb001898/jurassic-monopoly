import {
  T,
  pi,
  TAU,
  group,
  mesh,
  vec,
  smooth,
  ball,
  cyl,
  rod,
  pipe,
  surface,
  sin,
  cos,
  abs,
  rand,
  pick,
} from './kit.js';

// Rounded, asymmetric rock facets. Hard edges are reserved for split basalt.
const cliff = new T.DodecahedronGeometry(1, 1);
const basalt = new T.IcosahedronGeometry(1, 0);
const rounded = new T.IcosahedronGeometry(1, 1);
for (const geo of [cliff, rounded]) {
  const v = geo.attributes.position,
    n = geo.attributes.normal;
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i);
    const l = 1 + 0.086 * sin(4 * x + 3 * z) * cos(4 * y - 2 * z) + 0.06 * sin(6 * z + 2 * y);
    v.setXYZ(i, x * l, y * l, z * l);
    if (geo === rounded) n.setXYZ(i, x, y, z);
  }
}
export function stone(g, col, x, y, z, w, h, d, n = 0) {
  const m = mesh(g, n === 1 ? basalt : n === 2 ? cliff : rounded, col, x, y, z, w, h, d);
  m.rotation.set(rand(-0.144, 0.144), rand(-0.629, 0.629), rand(-0.206, 0.206));
  return m;
}
const greens = ['#348d48', '#88bd3c', '#0e8c61', '#267443', '#a3c94f'];
// Fold every blade over its centre vein. Outer palm blades split into
// alternating leaflets. Keep the tiny silhouettes on the horizon simple.
export function fronds(g, x, y, z, r, c = greens, n = 7, droop = 0, distant = false) {
  const vs = [],
    colors = [],
    idx = [];
  const phase = rand(0, TAU),
    feathered = droop > 0.2 && !distant;
  const segments = distant ? 4 : feathered ? 16 : 7;
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n + phase,
      co = new T.Color(pick(c)),
      len = rand(0.78, 1.12) * r,
      tilt = rand(0.69, 1.26),
      base = vs.length / 3;
    for (let j = 0; j <= segments; j++) {
      const u = j / segments,
        curve = sin(u * pi),
        wave = sin(7 * u + i),
        cut = feathered && j % 2 ? 0.43 + 0.12 * wave : 1;
      const width = (0.009 + 0.165 * curve ** 0.796) * cut;
      const skew = 0.059 * sin(2.7 * u) * cos(i * 7.457);
      const h = 0.57 * sin(pi * u * 0.871) * tilt - droop * u * u;
      for (let k = -1; k <= 1; k++) {
        const w = width * k + skew,
          t = u - (feathered ? 0.116 : 0.065) * abs(k) * curve,
          fold = abs(k) * curve * (0.068 + 0.018 * wave) + k * 0.014 * curve;
        vs.push(
          x + (cos(a) * t + sin(a) * w) * len,
          y + (h - fold) * len,
          z + (sin(a) * t - cos(a) * w) * len,
        );
        const b = (0.481 + 0.666 * u) * (k === 0 ? 1.34 : 0.856 + 0.146 * wave);
        colors.push(co.r * b * (1 + 0.24 * u), co.g * b, co.b * b * (1.118 - 0.163 * u));
        if (j && k > -1) {
          const f = base + j * 3 + k + 1;
          idx.push(f - 4, f - 1, f, f - 4, f, f - 3);
        }
      }
    }
  }
  const leaf = mesh(g, surface(vs, idx, null, colors), '#ffffff');
  return leaf;
}

// A leaning palm grows a ring at the base of each shed frond. The bark and
// its scars share vertices, so even a strongly bent trunk has no loose rings.
function palmStem(parent, distant) {
  const segments = distant ? 5 : 11;
  const path = new T.CatmullRomCurve3(
    [vec(0, -0.17, 0), vec(0.085, 0.593, 0.016), vec(0.317, 1.566, 0), vec(0.221, 2.479, -0.088)],
    false,
    'catmullrom',
    0.5,
  );
  const v = [],
    rgb = [],
    ix = [];
  const rings = distant ? 4 : 8,
    cuts = distant
      ? [[0, 1, 1]]
      : [
          [0, 1.06, 0.61],
          [0.114, 1.115, 1.37],
          [0.287, 1.049, 1.07],
          [0.889, 0.991, 0.85],
        ];
  const color = new T.Color('#ab6131');
  for (let i = 0; i <= rings; i++)
    for (const [offset, width, b] of cuts) {
      const t = (i + offset) / rings;
      if (t > 1) break;
      const p = path.getPoint(t),
        d = path.getTangent(t);
      const u = vec(0, 0, 1).cross(d).normalize(),
        w = vec().crossVectors(d, u);
      const base = v.length / 3;
      for (let j = 0; j < segments; j++) {
        const a = (j * TAU) / segments,
          crease = 0.02 * sin(2 * a + 1.4 * i);
        const r =
          (0.199 - 0.105 * t + 0.048 * (1 - smooth(t * 3.45))) * width * (1 + 0.061 * sin(5 * a + t));
        const vertex = p
          .clone()
          .addScaledVector(u, r * cos(a))
          .addScaledVector(w, r * sin(a))
          .addScaledVector(d, crease);
        v.push(...vertex.toArray());
        const k = b * (0.723 + 0.26 * t + 0.077 * cos(3 * a - t));
        rgb.push(color.r * k, color.g * k, color.b * k);
        if (base) {
          const m = base + j,
            n = base + ((j + 1) % segments);
          ix.push(m - segments, n - segments, m, m, n - segments, n);
        }
      }
    }
  mesh(parent, surface(v, ix, null, rgb), '#ffffff');
}
function coconutPalm(a, distant) {
  palmStem(a, distant);
  const leaves = ['#60a940', '#0b9361', '#74bb4a', '#247d4f'];
  fronds(a, 0.22, 2.398, -0.088, 1.697, leaves, 9, 0.603, distant);
  fronds(a, 0.22, 2.421, -0.086, 1.262, greens, 7, 0.071, distant);
  if (!distant) {
    for (let i = 0; i < 4; i++) {
      const u = i * 2.386;
      ball(
        a,
        i === 1 ? '#cc8d36' : '#bb762b',
        0.22 + 0.142 * cos(u),
        2.22 - 0.067 * (i % 2),
        -0.07 + 0.133 * sin(u),
        0.113,
        0.144,
        0.113,
        8,
      );
    }
  }
}

// Shape the overlapping sprays, including the shaded underside and the
// axial folds that lead to each needle tuft. The tip is the last ring.
function conifer(a) {
  cyl(a, '#75402b', 0, 0.96, 0, 0.103, 0.219, 2.17, 10);
  const v = [],
    rgb = [],
    ix = [];
  const levels = ['#08705a', '#158657', '#408f40', '#6ab444'];
  const profile = [
    [0.01, 0.177, 0.235],
    [0.65, 0.103, 0.314],
    [0.934, 0.055, 0.579],
    [1, 0.087, 0.873],
    [0.957, 0.161, 1.078],
    [0.651, 0.377, 0.96],
    [0.374, 0.633, 0.84],
    [0.136, 0.927, 1.13],
    [0.006, 1.051, 1.23],
  ];
  for (let i = 0; i < 4; i++) {
    const shade = new T.Color(levels[i]),
      lobes = 8 - i,
      sides = 5 * lobes;
    for (const [j, [width, h, k]] of profile.entries()) {
      const base = v.length / 3;
      for (let q = 0; q < sides; q++) {
        const theta = (q * TAU) / sides;
        const twist = i * 0.65 + theta + 0.081 * h;
        const ridge = 0.5 + 0.5 * cos(theta * lobes);
        const drape = Math.pow(ridge, 0.78) * (1 + 0.253 * sin(3 * theta + i));
        const size = 0.948 - 0.151 * i;
        const r =
          width * size * (0.884 + 0.181 * drape + 0.058 * cos(3 * theta + i) + 0.037 * sin(7 * theta - i));
        const y = 0.695 + i * 0.526 + h + width * width * (0.081 * sin(theta * 3 + i) - 0.144 * drape);
        v.push(sin(twist) * r + 0.067 * h * h, y, cos(twist) * r + 0.041 * h);
        const gain =
          k * (0.841 + 0.148 * ridge + 0.118 * cos(2 * theta + i)) * (i === 3 || h < 0.25 ? 1 : 0.739);
        rgb.push(
          shade.r * gain * (0.981 + 0.35 * ridge),
          shade.g * gain,
          shade.b * gain * (1.1 - 0.281 * ridge),
        );
        if (j) {
          const m = base + q,
            n = base + ((q + 1) % sides);
          ix.push(m - sides, n - sides, m, m, n - sides, n);
        }
      }
    }
  }
  mesh(a, surface(v, ix, null, rgb), '#ffffff');
}

// A sculpted lobed canopy with small, brighter leaves attached to the outer
// shoulders. Decoration and terrain use the same seeded planting sequence.
function crown(parent, hue, x, y, z, w, h, d) {
  const shade = new T.Color(hue);
  const v = [],
    rgb = [],
    ix = [],
    n = 21,
    rows = 9;
  const rx = rand(-0.144, 0.144),
    ry = rand(-0.629, 0.629),
    rz = rand(-0.206, 0.206);
  const phase = ry * 7.117 + x;
  for (let j = 0; j <= rows; j++) {
    const u = j / rows;
    const latitude = pi * (u - 0.5);
    const r = 0.005 + cos(latitude) ** 0.827;
    const base = v.length / 3;
    for (let q = 0; q < n; q++) {
      const a = (q * TAU) / n;
      const lobe = cos(7 * a + phase + 0.527 * sin(latitude * 4 + a));
      const high = sin(4 * a + latitude * 2.987 + phase);
      const bulge = 0.093 * lobe + 0.061 * high + 0.047 * sin(latitude * 10.21 + phase);
      const radius = r * (1 + bulge);
      const dy =
        r * (0.079 * high + 0.084 * cos(a * 3 + phase) + 0.058 * sin(5 * a + latitude * 5 + phase));
      v.push(radius * sin(a), sin(latitude) + dy, radius * cos(a));
      const k = 0.501 + 0.523 * smooth(u * 1.27) + bulge * 0.74 + 0.071 * cos(a * 2 + phase);
      rgb.push(shade.r * k * (0.79 + 0.467 * u), shade.g * k, shade.b * k * (1.25 - 0.351 * u));
      if (j) {
        const m = base + q,
          p = base + ((q + 1) % n);
        ix.push(m - n, p - n, m, m, p - n, p);
      }
    }
  }
  // Each leaf springs from the surface. The centre vein catches more light.
  for (let j = 0; j < 7; j++) {
    const lat = j % 2 ? 5 : 6,
      q = (j * 5 + Math.floor(phase + 7)) % n;
    const index = (lat * n + q) * 3;
    const angle = (q * TAU) / n;
    for (const side of [-1, 1]) {
      const start = v.length / 3;
      for (const [u, t, light] of [
        [0, 0, 0.799],
        [0.074, 0.136, 1.2],
        [0.136, 0.126, 1.36],
        [0.207, 0.106, 1.087],
        [0.253, 0.221, 1.216],
      ]) {
        const k = u ? 0.035 + u * (0.496 + 0.155 * side) - t * 0.19 : -0.043;
        const offset = side * u;
        v.push(
          v[index] + k * sin(angle) + offset * cos(angle),
          v[index + 1] + t,
          v[index + 2] + k * cos(angle) - offset * sin(angle),
        );
        rgb.push(shade.r * light * 1.32, shade.g * light, shade.b * 0.837 * light);
      }
      for (const [l, m, p] of [
        [0, 2, 1],
        [0, 3, 2],
        [1, 2, 4],
        [2, 3, 4],
      ]) {
        ix.push(start + l, start + (side > 0 ? m : p), start + (side > 0 ? p : m));
      }
    }
  }
  const top = mesh(parent, surface(v, ix, null, rgb), '#ffffff', x, y, z, w, h, d);
  top.rotation.set(rx, ry, rz);
}

export function tree(g, x, y, z, s, k = 0, distant = false) {
  const a = group(g, x, y, z);
  a.scale.setScalar(s);
  a.rotation.y = rand(0, TAU);
  if (k === 1) {
    coconutPalm(a, distant);
  } else if (k === 2) {
    conifer(a);
  } else {
    const bark = k === 4 ? '#673924' : '#844626';
    pipe(
      a,
      bark,
      [
        [0, -0.148, 0],
        [-0.047, 0.67, 0.043],
        [0.11, 1.28, -0.05],
        [0, 2.372, 0],
      ],
      [0.285, 0.19, 0.16, 0.12],
      7,
      7,
    );
    for (let i = 0; i < 4; i++) {
      const b = i * 1.92,
        u = 0.566 * cos(b),
        v = 0.554 * sin(b);
      rod(a, bark, [u * 0.126, 1.09, v * 0.116], [u, 1.906 + i * 0.135, v], 0.113, 0.063, 6);
      rod(a, bark, [0, 0.54, 0], [u, -0.027, v], 0.121, 0.077, 6);
      crown(
        a,
        k === 3
          ? ['#f07832', '#ffbb38', '#da5426', '#ffa539'][i]
          : k === 4
            ? ['#7258ae', '#9c6cce', '#7759ac', '#d48eca'][i]
            : ['#328945', '#148256', '#79af38', '#4da946'][i],
        u,
        1.844 + i * 0.208,
        v,
        0.838,
        0.701,
        0.798,
      );
      if (i % 2 === 0)
        crown(
          a,
          k === 3 ? '#ffcc57' : k === 4 ? '#fe9abe' : '#a0cb4b',
          u + 0.113,
          2.211 + i * 0.212,
          v - 0.18,
          0.652,
          0.515,
          0.681,
        );
    }
  }
  return a;
}
// Small herbs have their own seed, so adding a tuft never moves a tree,
// an animal, or a building. This geometry is batched by terrain sector.
export function pasture(g, x, y, z, size, dry, seed) {
  const verts = [],
    rgb = [],
    ix = [];
  const hues = dry
    ? ['#db7033', '#bd9c39', '#ffd36b', '#96632c']
    : ['#208345', '#78ad32', '#bccc4d', '#3d963a'];
  const n = 4 + (seed % 4),
    tone = new T.Color();
  const angle = seed * 0.581;
  for (let j = 0; j < n; j++) {
    const a = angle + j * 2.39996;
    const s = size * (0.668 + 0.332 * sin(j * 1.42 + seed));
    const width = s * (dry ? 0.181 : 0.242);
    const reach = 0.23 + j / n;
    const base = verts.length / 3;
    tone.set(hues[(seed + j) % 4]);
    for (const [u, h, k, v] of [
      [0, -0.27, 0, 0.256],
      [0.32, 0.43, -1, 0.716],
      [0.32, 0.43, 1, 0.574],
      [0.64, 0.68, 0, 0.957],
      [1, 0.743 + 0.306 * cos(a), 0, 1.284],
    ]) {
      verts.push(
        x + cos(a) * u * s * reach + sin(a) * k * width,
        y + h * s,
        z + sin(a) * u * s * reach - cos(a) * k * width,
      );
      rgb.push(tone.r * v, tone.g * v, tone.b * v);
    }
    ix.push(
      base,
      base + 1,
      base + 2,
      base + 1,
      base + 3,
      base + 2,
      base + 1,
      base + 4,
      base + 3,
      base + 3,
      base + 4,
      base + 2,
    );
  }
  return mesh(g, surface(verts, ix, null, rgb), '#ffffff');
}

function bloom(g, u, y, v, c, i) {
  const positions = [0, 0, 0],
    ix = [],
    colors = [],
    shade = new T.Color(c),
    n = 20;
  colors.push(shade.r * 0.821, shade.g * 0.49, shade.b * 0.37);
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < n; k++) {
      const a = (TAU * k) / n,
        edge = 0.5 + 0.5 * cos(5 * a);
      const r = [0.044, 0.098, 0.139][j] * (0.62 + 0.38 * edge);
      const height = [0.024, 0.048, 0.077][j] * (0.71 + 0.42 * edge);
      positions.push(r * sin(a), height, r * cos(a));
      const b = 0.65 + 0.133 * j + 0.255 * edge;
      colors.push(shade.r * b, shade.g * b, shade.b * b);
      const p = 1 + j * n + k,
        q = 1 + j * n + ((k + 1) % n);
      if (!j) ix.push(0, p, q);
      else ix.push(p - n, p, q, p - n, q, q - n);
    }
  const petals = mesh(g, surface(positions, ix, null, colors), '#ffffff', u, y, v);
  petals.rotation.set(0.695 * cos(i * 1.809), 0.437 * i, 0.652 * sin(i * 1.809));
  ball(petals, '#ffe287', 0, 0.045, 0, 0.044, 0.039, 0.044, 6);
}

export function flowers(g, x, y, z, c = '#ffc13e') {
  for (let i = 0; i < 4; i++) {
    const u = x + 0.181 * cos(i * 1.809),
      v = z + 0.178 * sin(i * 1.809),
      h = rand(0.179, 0.362);
    cyl(g, '#62882d', u, y + h * 0.48, v, 0.015, 0.021, h, 4);
    bloom(g, u, y + h, v, c, i);
  }
}
