import {
  T,
  pi,
  TAU,
  group,
  mesh,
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
export function fronds(g, x, y, z, r, c = greens, n = 7, droop = 0) {
  const vs = [],
    colors = [],
    idx = [];
  const phase = rand(0, TAU),
    segments = droop > 0.2 ? 12 : 6;
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n + phase,
      co = new T.Color(pick(c)),
      len = rand(0.78, 1.12) * r,
      tilt = rand(0.69, 1.26),
      base = vs.length / 3;
    for (let j = 0; j <= segments; j++) {
      const u = j / segments;
      for (let k = -1; k <= 1; k++) {
        const folded = k === 0;
        const serration = droop > 0.2 && j % 2 === 1 ? 0.66 : 1;
        const width = (0.012 + 0.147 * sin(u * pi)) * k * serration,
          h = 0.57 * sin(pi * u * 0.871) * tilt - 0.086 * abs(k) * sin(pi * u) - droop * u * u,
          t = u - 0.046 * abs(k) * sin(pi * u);
        vs.push(
          x + (cos(a) * t + sin(a) * width) * len,
          y + h * len,
          z + (sin(a) * t - cos(a) * width) * len,
        );
        const brightness = (0.422 + 0.713 * u) * (folded ? 1.16 : 1);
        colors.push(co.r * brightness, co.g * brightness, co.b * brightness);
        if (j && k > -1) {
          const f = base + j * 3 + k + 1;
          idx.push(f - 4, f - 1, f, f - 4, f, f - 3);
        }
      }
    }
  }
  return mesh(g, surface(vs, idx, null, colors), '#ffffff');
}
export function tree(g, x, y, z, s, k = 0) {
  const a = group(g, x, y, z);
  a.scale.setScalar(s);
  a.rotation.y = rand(0, TAU);
  if (k === 1) {
    pipe(
      a,
      '#925433',
      [
        [0, -0.11, 0],
        [0.085, 0.593, 0.016],
        [0.317, 1.566, 0],
        [0.221, 2.479, -0.088],
      ],
      [0.214, 0.163, 0.128, 0.107],
      9,
      8,
    );
    for (let j = 0; j < 5; j++) {
      const u = j / 5;
      const m = cyl(
        a,
        '#c08240',
        0.269 * sin(1.98 * u),
        0.292 + u * 2.15,
        0,
        0.18 - 0.06 * u,
        0.206 - 0.056 * u,
        0.065,
        7,
      );
      m.rotation.z = -0.223 * cos(2 * u);
    }
    fronds(a, 0.22, 2.37, -0.088, 1.697, ['#63ab41', '#0b9361', '#73bb4a', '#247d4f'], 9, 0.603);
    fronds(a, 0.22, 2.421, -0.086, 1.262, greens, 7, 0.071);
    for (let j = -1; j <= 1; j++)
      ball(a, '#d08b38', 0.211 + 0.18 * j, 2.214, 0.075, 0.132, 0.158, 0.132, 8);
  } else if (k === 2) {
    cyl(a, '#78402b', 0, 0.972, 0, 0.105, 0.219, 2.169, 8);
    const levels = ['#0a6550', '#138154', '#459953', '#71b242'];
    for (let i = 0; i < 4; i++) {
      const v = [],
        ix = [],
        cv = [],
        shade = new T.Color(levels[i]),
        size = 0.968 - i * 0.163;
      for (let j = 0; j < 4; j++)
        for (let q = 0; q < 13; q++) {
          const angle = (q * TAU) / 13 + 0.627 * i,
            p = j * 13 + q,
            n = j * 13 + ((q + 1) % 13);
          const r = size * [0.338, 1.01, 0.526, 0.025][j] * (1 + 0.144 * sin(6 * angle + i));
          const yy =
            0.674 + i * 0.515 + [0.137, 0.062, 0.442, 1.043][j] + (j === 1 ? 0.095 * cos(angle * 4) : 0);
          v.push(r * sin(angle), yy, r * cos(angle));
          const t = [0.32, 0.73, 1, 1.163][j];
          cv.push(shade.r * t, shade.g * t, shade.b * t);
          if (j) ix.push(p - 13, n - 13, p, p, n - 13, n);
        }
      mesh(a, surface(v, ix, null, cv), '#ffffff');
    }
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
      stone(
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
        stone(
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
export function flowers(g, x, y, z, c = '#ffc13e') {
  for (let i = 0; i < 4; i++) {
    const u = x + 0.181 * cos(i * 1.809),
      v = z + 0.178 * sin(i * 1.809),
      h = rand(0.179, 0.362);
    cyl(g, '#62882d', u, y + h * 0.48, v, 0.015, 0.021, h, 4);
    ball(g, c, u, y + h, v, 0.122, 0.078, 0.118, 6);
    ball(g, '#ffeb84', u, y + h + 0.053, v, 0.056, 0.047, 0.055, 5);
  }
}
