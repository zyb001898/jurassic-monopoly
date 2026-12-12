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
} from './kit.js';
import { water, falls, fireflies } from './weather.js';
import { route, radial, angleOf, elevation, diff } from './route.js';

const cliff = new T.DodecahedronGeometry(1, 0),
  basalt = new T.IcosahedronGeometry(1, 0);
export function stone(g, col, x, y, z, w, h, d, n = 0) {
  let m = mesh(g, n ? basalt : cliff, col, x, y, z, w, h, d);
  m.rotation.set(rand(-0.16, 0.16), rand(-0.31, 0.31), rand(-0.18, 0.18));
  return m;
}
const greens = ['#459e56', '#91c442', '#239569', '#408948', '#b0d446'];
export function fronds(g, x, y, z, r, c = greens, n = 7, droop = 0) {
  let vs = [],
    cols = [],
    ix = [];
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n,
      co = new T.Color(pick(c)),
      l = rand(0.75, 1.14) * r,
      tilt = rand(0.64, 1.32),
      base = vs.length / 3;
    for (let j = 0; j <= 5; j++)
      for (let k = -1; k <= 1; k++) {
        let t = j / 5,
          width = (0.018 + 0.16 * sin(t * pi)) * k,
          h = 0.52 * sin(pi * t * 0.82) * tilt - 0.068 * abs(k) * sin(pi * t) - droop * t * t;
        vs.push(x + (cos(a) * t + sin(a) * width) * l, y + h * l, z + (sin(a) * t - cos(a) * width) * l);
        let bright = 0.62 + 0.52 * t;
        cols.push(co.r * bright, co.g * bright, co.b * bright);
        if (j && k > -1) {
          let f = base + 3 * j + k + 1;
          ix.push(f - 4, f - 1, f, f - 4, f, f - 3);
        }
      }
  }
  let geom = surface(vs, ix, null, cols);
  let leaf = mesh(g, geom, '#ffffff');
  return leaf;
}
export function tree(g, x, y, z, s, k = 0) {
  const a = group(g, x, y, z);
  a.scale.setScalar(s);
  if (k === 1) {
    cyl(a, '#82442b', 0, 1.16, 0, 0.12, 0.23, 2.37, 8).rotation.z = -0.12;
    for (let j = 0; j < 8; j++)
      cyl(
        a,
        '#bd7a48',
        -0.11 + j * 0.035,
        0.19 + j * 0.279,
        0,
        0.236 - 0.012 * j,
        0.246 - 0.012 * j,
        0.093,
        8,
      ).rotation.z = -0.12;
    fronds(a, 0.138, 2.31, 0, 1.68, ['#58ae3e', '#079669', '#47bd5c', '#3a8d4e'], 9, 0.55);
    fronds(a, 0.13, 2.42, 0, 1.12, greens, 6, 0.06);
    for (let j = -1; j <= 1; j++) ball(a, '#d38939', 0.13 + 0.2 * j, 2.17, 0.148, 0.142, 0.161, 0.14, 8);
  } else if (k === 2) {
    cyl(a, '#7d4736', 0, 0.81, 0, 0.113, 0.19, 1.68, 8);
    for (let j = 0; j < 3; j++)
      cyl(
        a,
        ['#146a56', '#218658', '#51a754'][j],
        0,
        1.33 + j * 0.65,
        0,
        0.08,
        0.964 - j * 0.19,
        1.44,
        8,
      ).rotation.y = j;
  } else {
    cyl(a, '#874933', 0, 0.91, 0, 0.14, 0.232, 1.82, 8);
    for (let j = 0; j < 3; j++) {
      let x = 0.552 * cos(2.094 * j),
        z = 0.544 * sin(2.094 * j);
      rod(a, '#914b30', [0, 0.92, 0], [x, 1.797, z], 0.084, 0.15, 7);
      ball(
        a,
        k === 3 ? ['#f79237', '#f5b63c', '#e46927'][j] : ['#47a84c', '#278754', '#7bbe41'][j],
        x,
        1.84 + j * 0.157,
        z,
        0.96,
        0.646,
        0.87,
        8,
      );
    }
    ball(a, k === 3 ? '#ffcf5f' : '#83cc4e', 0, 2.438, 0, 0.86, 0.531, 0.886, 9);
  }
}
export function flowers(g, x, y, z, c = '#ffc13e') {
  for (let i = 0; i < 4; i++) {
    let u = x + 0.18 * cos(i * 1.8),
      v = z + 0.184 * sin(i * 1.8),
      h = rand(0.17, 0.43);
    cyl(g, '#60832d', u, y + h * 0.48, v, 0.016, 0.021, h, 4);
    ball(g, c, u, y + h, v, 0.11, 0.091, 0.106, 7);
    ball(g, '#ffed7a', u, y + h + 0.075, v, 0.055, 0.043, 0.055, 6);
  }
}
const zoneColor = ['#8fc54c', '#609e48', '#df9949', '#a56955', '#93ce70', '#e3bf72'].map(
  (c) => new T.Color(c),
);
const gulf = (id, r) =>
  Math.max(
    ...[24, 32].map(
      (k) => smooth((1.72 - abs(diff(k, id))) * 1.5) * smooth((r - 8.4) / 3.1) * smooth((18.556 - r) / 1.12),
    ),
  );
function coast(i) {
  return 22.45 + 0.463 * cos(i * 1.913) + 0.24 * sin(i * 4.72) + 0.234 * sin(i * 1.14);
}
function height(i, r) {
  const cur = elevation(i),
    base = mix(1.166, cur, smooth((r - 3.5) / 8));
  const land = base + 0.14 * sin(r * 1.35 + sin((i * TAU) / 9)) * (1 - smooth((r - 9) / 5)) * smooth(r / 3);
  return mix(land, -0.43, gulf(i, r)) - 0.31 * smooth(r - 20.42);
}
export function ground(x, z) {
  return height(angleOf(x, z), Math.hypot(x / 1.095, z / 0.925));
}
function island() {
  const verts = [],
    cols = [],
    idx = [],
    N = 216,
    rows = 39;
  for (let j = 0; j <= rows + 2; j++) {
    for (let k = 0; k <= N; k++) {
      const i = (k / N) * 36,
        r = coast(i) * Math.min(1, j / rows) + (j === rows + 1 ? 0.17 : 0),
        [x, z] = radial(i, r);
      let y = j <= rows ? height(i, r) : j === rows + 1 ? height(i, r) - 0.26 : -1.58;
      const t = (i + 0.5) / 6,
        base = Math.floor(t) % 6,
        frac = t % 1;
      let c = zoneColor[base].clone().lerp(zoneColor[(base + 1) % 6], smooth((frac - 0.73) * 3.7));
      c.lerp(new T.Color('#87b654'), 1 - smooth(r / 10));
      if (j > rows) c.set(j === rows + 1 ? '#b17a4f' : '#73432c');
      else if (j > rows - 3) c.lerp(new T.Color('#f5d689'), (0.699 * (j - rows + 3)) / 3);
      if (gulf(i, r) > 0.18) c.set('#ffdb8c');
      c.multiplyScalar(0.97 + 0.04 * cos(2 * x + cos(z * 3)) + 0.05 * sin(z * 1.3 + sin(x * 2.7)));
      verts.push(x, y, z);
      cols.push(c.r, c.g, c.b);
      const m = j * (N + 1) + k;
      if (j && k) idx.push(m - N - 2, m - 1, m, m - N - 2, m, m - N - 1);
    }
  }
  mesh(world, surface(verts, idx, null, cols), '#ffffff').material = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    shininess: 6,
    specular: 0x0b1007,
  });
  const waterMat = water(true),
    ocean = mesh(world, new T.CircleGeometry(620, 100), waterMat, 0, 0, 0);
  ocean.rotation.x = -pi / 2;
  ocean.receiveShadow = ocean.castShadow = false;
}
function volcano() {
  const mountain = group(world, -2.9, 0.896, -5.91),
    V = [],
    C = [],
    I = [],
    K = 37;
  mountain.scale.set(0.886, 1, 0.824);
  const shape = [
    [7.45, -0.3, '#815443'],
    [6.09, 1.22, '#9e6254'],
    [4.546, 2.515, '#6b555d'],
    [3.03, 4.63, '#543e47'],
    [2.06, 6.374, '#85493a'],
    [1.61, 6.58, '#ff7c23'],
    [1.405, 6.02, '#ef4322'],
  ];
  const rays = Array.from({ length: K }, () => [rand(0.89, 1.18), rand(-0.253, 0.32)]);
  for (let j = 0; j < shape.length; j++)
    for (let k = 0; k < K; k++) {
      const a = (k / K) * TAU,
        [w, h, tint] = shape[j],
        [l, d] = rays[k],
        r = w * l;
      V.push(r * sin(a), h + d, r * cos(a));
      let c = new T.Color(tint).multiplyScalar(0.93 + 0.26 * cos(4.4 * k));
      C.push(c.r, c.g, c.b);
      if (j) {
        let p = j * K + k,
          q = j * K + ((k + 1) % K);
        I.push(p - K, q - K, p, p, q - K, q);
      }
    }
  let geom = surface(V, I, null, C);
  let m = mesh(
    mountain,
    geom,
    new T.MeshPhongMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide, shininess: 2 }),
  );
  m.castShadow = true;
  const lava = luminous('#ff671f', '#ff5210', 1),
    heart = luminous('#ffc422', '#ff9414', 1);
  cyl(mountain, lava, 0, 5.93, 0, 1.96, 1.8, 0.3, 30);
  for (let i of [0, 5, 11, 18, 26, 32]) {
    const a = (i * TAU) / K,
      pts = shape.slice(0, 6).map(([w, h], j) => {
        let r = w * rays[i][0] + 0.136;
        return [r * sin(a) + 0.091 * sin(j * 2), h + rays[i][1] + 0.08, r * cos(a) + 0.12 * cos(j * 2)];
      });
    pipe(mountain, lava, pts, 0.171, 17, 7);
    pipe(
      mountain,
      heart,
      pts.map(([x, y, z]) => [x, y + 0.131, z]),
      0.069,
      17,
      6,
    );
  }
  glow(mountain, 0, 6.71, 0, 7.5, '#ff7927', 1.26);
  for (let k = 0; k < 14; k++) {
    const a = rand(0, TAU),
      r = rand(0.39, 1.49),
      s = rand(0.033, 0.121);
    const o = ball(mountain, heart, r * sin(a), 6.41, r * cos(a), s, s * 1.58, s, 7);
    motions.push((t) => {
      let u = (0.6 * t + k * 0.163) % 1;
      o.position.y = 6.23 + u * 2.595;
      o.scale.setScalar(s * (1 - u * u));
    });
  }
  for (let j = 0; j < 9; j++) {
    let puff = ball(mountain, '#ffe1be', 0, 7, 0, 0.5, 0.5, 0.5, 9);
    const mat = (puff.material = new T.MeshBasicMaterial({
      color: '#ffeed2',
      transparent: true,
      depthWrite: false,
      opacity: 0.26,
    }));
    puff.castShadow = false;
    motions.push((t) => {
      let u = (0.136 * t + j / 9) % 1;
      puff.position.set(0.67 * sin(11 * u) + u * 1.98, 6.49 + u * 4.54, 0.184 * cos(8 * u));
      puff.scale.setScalar(0.44 + u * 0.94);
      mat.opacity = 0.339 * (1 - u);
    });
  }
}
function cascades() {
  const g = group(world, -1, 0.38, 10.23);
  // Local origin of the waterfall template lies at the lip of the cliff.
  g.position.set(2.54, 0.38, 11.68);
  falls(g);
  const b = group();
  for (let i = -4; i <= 4; i++) {
    const x = -1.72 + i * 0.862,
      h = i === 0 || abs(i) === 1 ? 3.34 : rand(2.2, 4.31);
    stone(b, pick(['#915f46', '#aa795b', '#b58357']), x, 1.77, 6.16, 0.995, h * 0.68, 1.55);
    for (let j = 0; j < 2; j++) stone(b, '#a27959', x + 0.2 * j, 1 + j * 0.69, 6.93, 0.73, 0.77, 0.72);
    if (abs(i) > 1) fronds(b, x, 3.42, 6.82, 0.78);
  }
  for (let s of [-1, 1])
    for (let k = 0; k < 4; k++)
      stone(b, k % 2 ? '#be9268' : '#ac7455', -1.7 + s * 1.46, 0.91 + 0.92 * k, 7.37, 0.56, 0.734, 0.63);
  stone(b, '#9bab45', -1.73, 3.678, 6.82, 1.5, 0.26, 1.05);
  bake(b);
  const river = water(),
    path = new T.CatmullRomCurve3(
      [
        [-1.72, 8, 1.16],
        [-1.7, 9.49, 1.99],
        [-0.96, 10.85, 1.42],
        [0.5, 12.65, 1.39],
        [0.18, 15.19, 0.93],
        [0, 17.5, 1],
        [0.3, 20.86, 1.39],
        [0, 22.55, 1.86],
      ].map((p) => vec(...p)),
    );
  let v = [],
    uv = [],
    ix = [];
  const bank = group();
  for (let k = 0; k <= 80; k++) {
    let u = k / 80,
      p = path.getPoint(u),
      d = path.getTangent(u),
      l = Math.hypot(d.x, d.y);
    for (let s of [-1, 1]) {
      const x = p.x + (s * p.z * d.y) / l,
        z = p.y - (s * p.z * d.x) / l;
      v.push(x, k < 70 ? 0.76 : mix(0.76, 0.01, (k - 70) / 10), z);
      uv.push(u, 0.5 + 0.5 * s);
      if (k % 3 === 0 && z < 16)
        stone(bank, pick(['#ede0bf', '#b89c75', '#cfbe90']), x, 0.751, z, 0.241, 0.135, 0.203);
    }
    let i = k * 2;
    if (i) ix.push(i - 2, i - 1, i, i - 1, i + 1, i);
  }
  mesh(world, surface(v, ix, uv), river).castShadow = false;
  bake(bank);
}
export function terrain() {
  island();
  volcano();
  cascades();
  fireflies();
  spring();
  for (let s = 0; s < 6; s++) {
    const b = group(),
      rim = group();
    for (let k = 0; k < 48; k++) {
      const i = s * 6 + k / 8,
        r = coast(i),
        [x, z] = radial(i, r),
        h = height(i, r);
      if (k % 2 === 0)
        stone(
          rim,
          pick(['#ae774c', '#c4905d', '#bb875a', '#dcb37c']),
          x,
          h * 0.41 - 0.365,
          z,
          rand(0.51, 0.888),
          h * 0.663 + 0.58,
          0.682,
        );
      if (k % 3 === 1)
        stone(
          rim,
          s === 5 ? '#fff0ab' : s === 2 ? '#ffcf66' : '#82b341',
          x,
          h - 0.072,
          z,
          0.57,
          0.22,
          0.639,
          1,
        );
      if (k % 4 === 0) {
        const [x, z] = radial(i, 21.12);
        if (k % 8 === 0) flowers(b, x, ground(x, z), z, pick(['#ffb21b', '#fb6036', '#fffbd6']));
        else fronds(b, x, ground(x, z), z, 0.442, greens, 5);
      }
      if (k % 6 === 2) {
        let [x, z] = radial(i, rand(23.5, 25.9));
        stone(rim, '#947662', x, 0.067, z, 0.533, 0.438, 0.406);
        stone(rim, '#d3be8f', x + 0.36, 0.07, z + 0.36, 0.25, 0.287, 0.432);
      }
      if (k % 2 === 1) {
        let [x, z] = radial(i, rand(15.92, 17.47)),
          y = ground(x, z);
        if (y > 0) fronds(b, x, y - 0.026, z, rand(0.29, 0.75), greens, 5);
      }
    }
    for (let j = 0; j < 36; j++) {
      let i = s * 6 + rand(-0.5, 5.5),
        r = rand(6.34, 13.36),
        [x, z] = radial(i, r),
        y = ground(x, z);
      if (
        [1, 4, 8, 12, 18, 24, 28, 32].some((v) => Math.abs(diff(i, v)) < 1.36 && r > 11.32) ||
        y < 0.14 ||
        Math.hypot(x + 3.4, z + 6.3) < 5.64 ||
        (s === 0 && abs(x + 1.6) < 4.5) ||
        (s === 4 && i < 25.3)
      )
        continue;
      let size = rand(0.68, 1.19);
      if (s === 2 || s === 3) {
        if (j % 3 === 1) tree(b, x, y, z, size * 0.77, 3);
        else
          stone(
            b,
            s === 3 ? '#644d4f' : '#c78043',
            x,
            y + 0.43,
            z,
            size * 1.11,
            size * rand(1.03, 2.76),
            size,
          );
      } else tree(b, x, y - 0.1, z, size, s === 1 ? 2 : s >= 4 ? 1 : j % 3 === 0 ? 1 : 0);
    }
    bake(b);
    bake(rim);
  }
  const far = group();
  for (let i = 0; i < 60; i++) {
    let [x, z] = radial(i * 0.6, rand(52, 63));
    stone(
      far,
      pick(['#30928b', '#5fb3a5', '#519380']),
      x,
      -1,
      z,
      rand(2, 5.1),
      rand(1.1, 4.66),
      rand(2.1, 4.3),
    );
    if (i % 4 === 0)
      for (let j = -2; j <= 2; j++)
        ball(far, '#fff7dd', x + j * 1.71, 5.232 + cos(j) * 0.521, z, 2.236, 0.677, 1.55, 9);
  }
  bake(far, false);
}

// The spring feeds the main cascade. A loop of pumice keeps the hot slope separate from the shore.
function spring() {
  const bank = group(),
    lakeMat = water(true);
  for (let j = 0; j < 47; j++) {
    const a = (TAU * j) / 47,
      x = 2.07 + 5.027 * sin(a),
      z = 2.19 + 3.124 * cos(a),
      h = ground(x, z);
    const c = z < 1 ? '#765b55' : '#ab7957',
      r = rand(0.54, 1.014);
    stone(bank, c, x, 1.34, z, r, 1.392 + 0.45 * sin(a * 6), r);
    stone(bank, a < 3 ? '#9abd4b' : '#75ad43', x, 2.52 + 0.39 * sin(a * 6), z, 0.808, 0.262, 0.732);
    if (j % 3 === 0) fronds(bank, x, 2.581 + 0.411 * sin(a * 6), z, 0.82);
    if (j % 4 === 0 && x > 4.2) tree(bank, x, 2.408, z, 0.678, 1);
  }
  const l = mesh(bank, new T.CircleGeometry(1, 66), lakeMat, 2.07, 2.248, 2.19, 5.18, 3.283, 1);
  l.rotation.x = -pi / 2;
  l.castShadow = false;
  for (let j = -4; j <= 4; j++) {
    const h = 0.5 * cos(j * 0.354);
    cube(
      bank,
      j % 2 ? '#c68449' : '#edb769',
      1.66 + 0.442 * j,
      2.56 + h,
      2.49,
      0.482,
      0.153,
      1.264,
    ).rotation.z = -0.34 * sin(j * 0.354);
    for (let k of [-1, 1]) {
      cyl(bank, '#874128', 1.66 + 0.442 * j, 2.86 + h, 2.49 + k * 0.581, 0.045, 0.048, 0.72, 6);
      if (j < 4)
        rod(
          bank,
          '#ffc76f',
          [1.66 + 0.442 * j, 3.17 + h, 2.49 + k * 0.581],
          [1.66 + 0.442 * (j + 1), 3.17 + 0.5 * cos((j + 1) * 0.354), 2.49 + k * 0.581],
          0.035,
        );
    }
  }
  for (let i = 0; i < 39; i++) {
    let a = i * 2.398,
      x = -3.4 + 6.37 * sin(a),
      z = -6.3 + 6.32 * cos(a);
    if (z < -11 || z > -0.32 || x < -8.34) continue;
    let y = ground(x, z),
      s = rand(0.68, 1.291);
    stone(bank, i % 2 ? '#563f43' : '#7b4f43', x, y + 0.36, z, s, s * rand(0.66, 1.27), s, 1);
    if (i % 4 === 0) tree(bank, x, y + 0.48, z, 0.634, 3);
  }
  for (let j = 0; j < 6; j++) {
    const c = j % 2 ? '#61bb54' : '#91c244',
      x = rand(2.42, 4.71),
      z = rand(1.42, 3.38);
    cyl(bank, c, x, 2.276, z, 0.286, 0.21, 0.039, 9);
    ball(bank, '#ffd88c', x, 2.35, z, 0.116, 0.114, 0.113, 9);
  }
  bake(bank);
}
