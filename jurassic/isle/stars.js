// Two costumed travellers. Positive Z faces the audience. A local frame for
// each accessory lets hair, ribbons, flukes and sleeves settle at different rates.
import {
  T,
  pi,
  TAU,
  vec,
  group,
  ball,
  rod,
  lathe,
  mesh,
  pipe,
  ring,
  torus,
  cube,
  surface,
  bake,
  sin,
  cos,
  abs,
  clamp,
  mix,
  smooth,
  max,
} from './kit.js';
import { loft, hinge } from './craft.js';
import { tideHair, bobHair, sweep } from './tresses.js';
import { portrait } from './portraits.js';
import { tapPressure, TOSS } from './motion.js';
import { DIE_PIPS, DIE_VIEWS } from '../dice.js';
import { legs } from './milk.js';

const velvet = '#343b68',
  fold = '#1e254d',
  lace = '#fff8f2',
  shadow = '#cdc9ec',
  skin = '#ffd9be',
  black = '#211c30',
  panel = '#39343a',
  silver = '#acaabc',
  butter = '#ffc332';

function bow(parent, x, y, z, color, size) {
  const g = group(parent, x, y, z);
  g.scale.setScalar(size);
  for (const sign of [-1, 1]) {
    const lobe = group(g);
    lobe.rotation.z = sign * -0.079;
    ball(lobe, color, sign * 0.096, 0, 0, 0.086, 0.104, 0.056, 14);
    pipe(
      lobe,
      color,
      [
        [sign * 0.037, 0, 0],
        [sign * 0.066, 0.059, 0],
        [sign * 0.085, 0.094, 0],
      ],
      0.029,
      6,
      6,
    );
    sweep(
      g,
      [
        [0, 0, -0.009, 0.031, 0.017, 0],
        [0.09, -0.151, -0.012, 0.047, 0.018, 0],
        [0.124, -0.205, 0, 0.043, 0.018, 0],
        [0.127, -0.214, 0, 0.036, 0.013, 0],
        [0.134, -0.22, 0, 0.001, 0.001, 0],
      ],
      color,
      color,
      { s: sign, sides: 10, steps: 3, groove: 0.006 },
    );
  }
  ball(g, color, 0, 0, 0.025, 0.056, 0.066, 0.048, 12);
  return g;
}

function bonnet(head) {
  const cap = group(head);
  const strand = group(head, 0, 0.559, 0.06);
  // A continuous gathered band with scalloped edges, cream piping, embroidery
  // and inset pleats. The front of the cap only rises above the fringe.
  const n = 168,
    m = 11,
    pts = [],
    rim = [],
    ix = [],
    c = [],
    v = [];
  const white = new T.Color('#fff9fa'),
    lilac = new T.Color('#c2bbd9'),
    tmp = new T.Color();
  for (let i = 0; i <= n; i++) {
    const a = (i / n - 0.5) * 3.021,
      ruffle = cos(a * 14.56);
    const scallop = 0.041 * ruffle;
    for (let j = 0; j <= m; j++) {
      const u = j / m;
      const r = 0.484 + u * (0.149 + scallop * 0.447) + 0.019 * sin(u * pi);
      const x = r * sin(a),
        y = 0.057 + r * cos(a);
      const z = 0.184 - u * 0.092 + sin(u * pi) * 0.045 + 0.047 * ruffle * (0.4 + u * 0.81);
      v.push(x, y, z);
      tmp.copy(white).lerp(lilac, 0.431 * (1 - ruffle) * (0.224 + u * 0.778));
      c.push(tmp.r, tmp.g, tmp.b);
      const k = i * (m + 1) + j;
      if (j && i) ix.push(k - m - 2, k - 1, k - m - 1, k - 1, k, k - m - 1);
      if (!j) pts.push([x * 1.042, 0.057 + (y - 0.057) * 1.042, 0.239]);
      if (j === m) rim.push([x, y, z]);
    }
    if (i > 0 && i < n && i % 12 === 0) {
      const r = 0.54;
      ball(cap, shadow, r * sin(a), 0.058 + r * cos(a), 0.156, 0.018, 0.018, 0.009, 9);
    }
  }
  const flap = surface(v, ix, null, c);
  const muslin = new T.MeshPhongMaterial({ side: T.DoubleSide, vertexColors: true });
  mesh(cap, flap, muslin);
  pipe(cap, lace, rim, 0.014, 149, 7);
  pipe(cap, shadow, pts, 0.035, 73, 11);
  pipe(
    cap,
    '#2b355f',
    pts.map(([x, y, z]) => [x, y, z + 0.032]),
    0.028,
    73,
    8,
  );
  for (let i = -6; i <= 6; i++) {
    const a = i * 0.222;
    const frill = ball(
      cap,
      i % 2 ? '#f2edf9' : lace,
      0.528 * sin(a),
      0.057 + 0.565 * cos(a),
      0.036,
      0.085,
      0.071,
      0.103,
      16,
    );
    frill.rotation.z = -a;
  }
  // The curl turns down into the crown rather than ending above the cap.
  sweep(
    strand,
    [
      [0.04, -0.012, 0, 0.033, 0.029, 1.48],
      [0.039, 0.081, 0, 0.056, 0.045, 1.48],
      [-0.026, 0.148, 0.016, 0.056, 0.043, 1.48],
      [-0.105, 0.147, 0.023, 0.041, 0.034, 1.48],
      [-0.151, 0.084, 0.009, 0.029, 0.026, 1.48],
      [-0.125, 0.03, 0.009, 0.004, 0.004, 1.48],
    ],
    '#2c345e',
    '#5969ad',
    { sides: 19, groove: 0.015 },
  );
  for (const s of [-1, 1]) {
    sweep(
      cap,
      [
        [0.423, -0.041, -0.017, 0.091, 0.105, 1.57],
        [0.535, -0.102, 0.02, 0.085, 0.091, 1.57],
        [0.611, -0.154, 0.019, 0.093, 0.077, 1.57],
        [0.71, -0.191, 0.012, 0.059, 0.043, 1.57],
        [0.747, -0.197, 0.012, 0.009, 0.004, 1.57],
      ],
      '#2b3262',
      '#3b497c',
      { s, groove: 0.012 },
    );
    sweep(
      cap,
      [
        [0.435, -0.148, 0, 0.069, 0.049, 1.57],
        [0.559, -0.207, 0.007, 0.076, 0.056, 1.57],
        [0.682, -0.225, 0.008, 0.055, 0.029, 1.57],
        [0.746, -0.199, 0.008, 0.004, 0.003, 1.57],
      ],
      shadow,
      lace,
      { s, groove: 0.005 },
    );
    const knot = bow(cap, s * 0.505, 0.037, 0.312, '#5da9e8', 0.77);
    knot.rotation.y = s * 0.36;
    knot.rotation.z = -s * 0.173;
    knot.scale.y *= 0.857;
    ball(knot, '#c98a43', 0, 0, 0.073, 0.037, 0.046, 0.022, 13);
    ball(knot, '#fff0ad', 0, 0.007, 0.084, 0.019, 0.031, 0.013, 11);
  }
  bake(cap);
  bake(strand);
  return ({ t, step }) => (strand.rotation.z = 0.093 * sin(t * 2.166) + 0.135 * step);
}

function hood(head) {
  const cap = group(head);
  // A single smooth cutaway surface, doubled at the edge. Keeping the opening
  // in its own angular coordinate avoids a fold across the top of the hood.
  const v = [],
    ix = [],
    col = [],
    ink = new T.Color('#353136'),
    highlight = new T.Color('#49434a');
  const rows = [
    [-0.424, 0.002, 0.002, -0.061],
    [-0.404, 0.332, 0.298, -0.078],
    [-0.367, 0.447, 0.399, -0.078],
    [-0.303, 0.536, 0.497, -0.063],
    [-0.18, 0.571, 0.563, -0.051],
    [-0.009, 0.552, 0.606, -0.049],
    [0.172, 0.514, 0.591, -0.041],
    [0.316, 0.466, 0.547, -0.039],
    [0.467, 0.381, 0.448, -0.032],
    [0.582, 0.271, 0.322, -0.034],
    [0.659, 0.124, 0.142, -0.044],
    [0.681, 0.001, 0.001, -0.047],
  ];
  const curve = new T.CatmullRomCurve3(
    rows.map(([y, x, z]) => vec(x, y, z)),
    false,
    'catmullrom',
    0.447,
  );
  const n = 96,
    m = 84,
    edge = [];
  function margin(y) {
    if (y < -0.36 || y > 0.323) return 0;
    const u = (y + 0.036) / 0.359;
    return max(
      0,
      Math.sqrt(1 - u * u) * Math.min(1, Math.sqrt((y + 0.36) / 0.049)) * (1.015 + 0.351 * u * u) -
        0.032 * u,
    );
  }
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      rad = curve.getPoint(t),
      u = t * (rows.length - 1),
      j = Math.min(rows.length - 2, Math.floor(u));
    const opening = margin(rad.y),
      zShift = mix(rows[j][3], rows[j + 1][3], smooth(u - j));
    for (let k = 0; k <= m; k++) {
      const a = mix(opening, TAU - opening, k / m);
      const x = rad.x * sin(a),
        y = rad.y,
        z = rad.z * cos(a) + zShift;
      v.push(x, y, z);
      if (!k && opening > 0.001) edge.push([x, y, z]);
      const c = ink.clone().lerp(highlight, 0.645 * t);
      col.push(c.r, c.g, c.b);
      const l = i * (m + 1) + k;
      if (i && k) ix.push(l - m - 2, l - m - 1, l - 1, l - 1, l - m - 1, l);
    }
  }
  const shell = mesh(
    cap,
    surface(v, ix, null, col),
    new T.MeshPhongMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      shininess: 12,
      specular: 0x111015,
    }),
  );
  shell.name = 'hood';
  const welt = group(cap);
  // Soft collar and hair lining behind the cheeks, inside the costume.
  ball(welt, '#27212b', 0, -0.349, 0.08, 0.394, 0.082, 0.236, 26);
  ball(welt, '#292229', 0, -0.061, 0.041, 0.47, 0.325, 0.286, 35);
  pipe(
    welt,
    '#38323a',
    rows.slice(1, -1).map(([y, , r, z]) => [0, y, z - r]),
    0.006,
    68,
    7,
  );
  for (const sign of [-1, 1]) {
    pipe(
      welt,
      '#342f36',
      edge.slice(4, -1).map(([x, y, z]) => [x * sign, y, z]),
      0.022,
      68,
      9,
    );
    const q = group(cap, sign * 0.202, 0.526, 0.321);
    q.rotation.order = 'YXZ';
    q.rotation.y = sign * 0.531;
    q.rotation.x = -0.618;
    ball(q, lace, 0, 0, 0, 0.061, 0.076, 0.021, 21);
    ball(q, black, 0, 0.0, 0.014, 0.039, 0.051, 0.013, 17);
  }
  const beak = group(cap, 0, 0.426, 0.465);
  loft(
    beak,
    [
      [-0.067, 0.001, 0.001, 0.067],
      [-0.058, 0.083, 0.078, 0.064],
      [-0.034, 0.167, 0.104, 0.053],
      [-0.017, 0.184, 0.118, 0.047],
      [0.011, 0.161, 0.122, 0.036],
      [0.065, 0.081, 0.079, 0.014],
      [0.089, 0.001, 0.001, -0.018],
    ],
    (c, x, y) => c.set(y < -0.045 ? '#e69c24' : '#ffc52f'),
    { steps: 4, sides: 33 },
  ).body.rotation.x = -0.131;
  bake(cap);
  return ({ t, act }) => (cap.rotation.z = 0.011 * sin(t * 2.616) + 0.012 * act);
}

function hem(parent, level, rx, rz, flute, color, size) {
  const pts = [];
  for (let i = 0; i <= 136; i++) {
    const a = (i * TAU) / 136;
    const gain = flute(a, 0.14);
    pts.push([sin(a) * rx * gain, level, cos(a) * rz * gain]);
  }
  pipe(parent, color, pts, size, 170, 6);
}

function apronBadge(apron) {
  // Small blue whale with a cream throat and three drops of spray.
  const mark = group(apron, 0.056, -0.062, 0.039);
  mark.scale.setScalar(0.72);
  const blue = '#5182c2';
  ball(mark, blue, 0, 0, 0.016, 0.105, 0.073, 0.009, 19);
  ball(mark, '#abcdec', -0.023, -0.027, 0.019, 0.066, 0.042, 0.009, 14);
  ball(mark, blue, 0.083, -0.021, 0.018, 0.066, 0.036, 0.009, 13).rotation.z = 0.46;
  for (const sign of [-1, 1]) {
    ball(mark, blue, 0.137 + sign * 0.029, 0.04, 0.02, 0.018, 0.044, 0.009, 12).rotation.z = -0.947 * sign;
    ball(mark, blue, -0.036 + 0.024 * sign, 0.105, 0.02, 0.01, 0.019, 0.007, 11).rotation.z = -0.659 * sign;
  }
  ball(mark, '#1c284d', -0.063, 0.011, 0.024, 0.01, 0.01, 0.007, 11);
  ball(mark, '#78b6e9', -0.034, 0.134, 0.019, 0.012, 0.021, 0.006, 11);
}
function skirt(g) {
  const dress = group(g);
  const wave = (a, t) => 1 + (0.041 + 0.019 * cos(t * pi)) * sin(a * 16 + 0.331 * t);
  const cream = new T.Color(lace),
    shadow = new T.Color('#d2c6e2');
  const satin = new T.Color(velvet),
    blue = new T.Color('#424e81');
  const lower = loft(
    dress,
    [
      [0.119, 0.428, 0.354],
      [0.148, 0.547, 0.456],
      [0.172, 0.548, 0.457],
      [0.214, 0.495, 0.417],
      [0.269, 0.439, 0.378],
    ],
    (c, x, y, z, a) => c.copy(cream).lerp(shadow, 0.386 - 0.3 * sin(a * 16)),
    { sides: 112, steps: 3, flute: wave },
  );
  lower.body.material.shininess = 19;
  loft(
    dress,
    [
      [0.185, 0.491, 0.405],
      [0.202, 0.538, 0.453],
      [0.246, 0.526, 0.442],
      [0.36, 0.446, 0.392],
      [0.488, 0.357, 0.309],
      [0.562, 0.3, 0.253],
      [0.668, 0.231, 0.205],
      [0.718, 0.221, 0.198],
    ],
    (c, x, y, z, a) =>
      c
        .copy(satin)
        .lerp(blue, 0.406 + 0.323 * sin(a * 16))
        .multiplyScalar(0.86 + 0.17 * sin(a * 16)),
    { sides: 112, steps: 4, flute: wave },
  );
  const trim = group(dress);
  hem(trim, 0.227, 0.538, 0.459, wave, '#e1bb7b', 0.005);
  hem(trim, 0.244, 0.531, 0.453, wave, '#c2935b', 0.004);
  const apron = group(dress, 0, 0.46, 0.351);
  apron.rotation.x = -0.527;
  // Fitted apron with a straight upper edge and a fluted scalloped hem.
  const v = [],
    col = [],
    tri = [],
    w = 38,
    h = 25;
  const panel = (u, t) => {
    const gain = 0.246 - 0.027 * t - 0.041 * (1 - t) ** 2;
    const x = u * gain;
    const y = 0.249 * t - (1 - t) * (0.203 - 0.048 * u * u - 0.079 * u ** 6);
    const z =
      0.024 - 0.067 * u * u - 0.014 * t + 0.027 * (1 - u * u) * sin(pi * t) + 0.009 * sin(u * 9) * (1 - t);
    return [x, y, z];
  };
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) {
      const t = j / h,
        u = (2 * i) / w - 1;
      v.push(...panel(u, t));
      const color = cream.clone().lerp(shadow, (0.14 + 0.125 * sin(u * 9)) * (1 - t));
      col.push(color.r, color.g, color.b);
      const k = j * (w + 1) + i;
      if (i && j) tri.push(k - w - 2, k - w - 1, k - 1, k - 1, k - w - 1, k);
    }
  mesh(apron, surface(v, tri, null, col), '#ffffff');
  const border = [];
  for (let i = 0; i < 7; i++) border.push(panel(-1, 1 - i / 7));
  for (let i = 0; i < 10; i++) border.push(panel(i / 5 - 1, 0));
  for (let i = 0; i < 8; i++) border.push(panel(1, i / 7));
  pipe(apron, '#dfd5eb', border, 0.022, 56, 8);
  for (const [i, [x, y, z]] of border.entries()) {
    ball(apron, lace, x, y, z, 0.041, 0.042, 0.021, 12).rotation.z = 0.223 * sin(i);
  }
  pipe(
    apron,
    '#fff9f6',
    border.map(([x, y, z]) => [x * 0.943, y * 0.907, z + 0.018]),
    0.012,
    68,
    7,
  );
  pipe(
    apron,
    '#daae77',
    border.map(([x, y, z]) => [x * 0.864, y * 0.838, z + 0.031]),
    0.004,
    68,
    6,
  );
  apronBadge(apron);
  ring(trim, fold, 0, 0.723, 0, 0.239, 0.049, 42).scale.y = 0.863;
  ring(trim, lace, 0, 0.676, 0, 0.241, 0.024, 42).scale.y = 0.935;
  // A sash over the waist, visible between the curls and moving flukes.
  const sash = group(trim, 0, 0.592, -0.363);
  sash.rotation.y = pi;
  for (const s of [-1, 1]) {
    sweep(
      sash,
      [
        [0, 0, 0, 0.032, 0.022, 1.57],
        [0.081, 0.014, 0.006, 0.046, 0.056, 1.57],
        [0.16, 0.021, -0.019, 0.041, 0.078, 1.57],
        [0.193, 0.018, -0.04, 0.032, 0.067, 1.57],
        [0.21, 0.004, -0.064, 0.003, 0.007, 1.57],
      ],
      '#c5bdd6',
      lace,
      { s, steps: 5, sides: 20, groove: 0.065 },
    );
    sweep(
      sash,
      [
        [0.012, 0, -0.017, 0.036, 0.019, 0],
        [0.081, -0.071, 0.01, 0.051, 0.015, 0.372],
        [0.149, -0.135, 0.027, 0.041, 0.018, 0.418],
        [0.218, -0.19, 0.022, 0.044, 0.016, 0.416],
        [0.229, -0.204, 0.024, 0.038, 0.001, 0.43],
      ],
      '#dccfe4',
      lace,
      { s, steps: 6, sides: 13, groove: 0.057 },
    );
    pipe(
      sash,
      '#dbd3e7',
      [
        [s * 0.035, 0.004, 0.029],
        [s * 0.079, 0.009, 0.057],
        [s * 0.103, 0.012, 0.052],
      ],
      0.006,
      9,
      5,
    );
  }
  cube(sash, lace, 0, 0, 0.023, 0.083, 0.095, 0.089, 0.026, 2);
  for (const s of [-1, 1]) {
    const tie = bow(trim, 0.361 * s, 0.325, 0.278, fold, 0.416);
    tie.rotation.y = 0.809 * s;
    ball(tie, '#d8a460', 0, 0, 0.092, 0.047, 0.043, 0.029, 12);
    for (let j = 0; j < 7; j++) {
      const a = 0.519 + j * 0.305;
      const r = wave(a * s, 0.17);
      const x = 0.512 * sin(a) * r * s,
        z = 0.444 * cos(a) * r;
      const brocade = group(trim, x, 0.279, z);
      brocade.rotation.y = a * s;
      for (const k of [-1, 1])
        ball(brocade, '#d8a76c', k * 0.013, 0, 0.003, 0.007, 0.02, 0.005, 7).rotation.z = k * 0.62;
    }
  }
  bake(trim);
  bake(apron);
  return ({ step, act, t }) => {
    dress.rotation.y = step * 0.117 + 0.024 * sin(2.18 * t);
    apron.rotation.x = -0.527 - 0.058 * abs(step) - 0.035 * act;
  };
}
function whaleTail(g) {
  const tail = group(g, 0, 0.337, -0.407);
  tail.name = 'flukes';
  sweep(
    tail,
    [
      [0, 0, 0.103, 0.089, 0.099, 0],
      [0, -0.014, 0, 0.102, 0.103, 0],
      [0.046, -0.07, -0.181, 0.119, 0.111, 0.083],
      [0.123, -0.108, -0.369, 0.119, 0.111, 0.344],
      [0.196, -0.072, -0.524, 0.091, 0.093, 0.291],
      [0.219, 0.058, -0.613, 0.077, 0.091, 0.192],
      [0.221, 0.134, -0.633, 0.077, 0.066, 0.17],
    ],
    fold,
    '#374984',
    { steps: 6, groove: 0.008 },
  );
  const fin = group(tail, 0.22, 0.086, -0.623);
  fin.scale.y = 0.872;
  for (const s of [-1, 1]) {
    sweep(
      fin,
      [
        [0.0, 0, 0, 0.09, 0.057, 0.179],
        [0.058, 0.078, 0.002, 0.12, 0.077, 0.202],
        [0.151, 0.155, 0.007, 0.104, 0.072, 0.291],
        [0.239, 0.226, 0.016, 0.061, 0.042, 0.274],
        [0.282, 0.286, 0.014, 0.025, 0.02, 0.256],
        [0.282, 0.311, 0.011, 0.001, 0.001, 0.33],
      ],
      '#303b7e',
      '#515b9c',
      { s, shine: 0.179, groove: 0.008 },
    );
  }
  bake(tail, true, new Set([fin]));
  bake(fin);
  return ({ t, step, act }) => {
    tail.rotation.y = -0.412 - 0.642 * sin(t * 1.879) + step * 0.117;
    // Float down below the sash on the backswing and lift away from
    // the skirt as she raises the ladle.
    tail.rotation.x = -0.147 + 0.216 * smooth(-tail.rotation.y) + 0.128 * act;
    tail.rotation.z = 0.066 * sin(t * 2.063) + act * 0.11;
    fin.rotation.z = 0.466 * tail.rotation.y + 0.092 * sin(3.26 * t);
    fin.rotation.x = 0.142 * sin(2.96 * t);
  };
}

function bowl(parent) {
  const g = group(parent);
  lathe(
    g,
    silver,
    [
      [0.003, -0.202],
      [0.095, -0.208],
      [0.196, -0.142],
      [0.259, -0.059],
      [0.269, 0.012],
      [0.259, 0.055],
      [0.243, 0.053],
      [0.229, -0.012],
      [0.128, -0.084],
      [0.001, -0.098],
    ],
    0,
    0,
    0,
    40,
  );
  ring(g, lace, 0, 0.029, 0, 0.259, 0.017, 39);
  const rice = group(g);
  ball(rice, '#fff6db', 0, -0.009, 0, 0.218, 0.072, 0.221, 21);
  for (let i = 0; i < 49; i++) {
    const a = i * 2.391,
      r = 0.201 * Math.sqrt(i / 49);
    ball(
      rice,
      i % 2 ? '#fff5de' : '#fff9f2',
      r * cos(a),
      0.048 - r * r * 1.136,
      r * sin(a),
      0.029,
      0.024,
      0.019,
      6,
    ).rotation.y = a;
  }
  bake(g);
  return g;
}
function ladle(parent) {
  const ladle = group(parent);
  rod(ladle, '#c87b33', [-0.126, -0.145, 0], [0.209, 0.214, 0.051], 0.023, 0.031, 10);
  ball(ladle, '#da974e', 0.251, 0.255, 0.046, 0.071, 0.106, 0.036, 15).rotation.z = -0.745;
  ball(ladle, '#efb85f', 0.246, 0.258, 0.058, 0.056, 0.081, 0.031, 14).rotation.z = -0.745;
  bake(ladle);
  return ladle;
}
function feast(g) {
  const top = group(g);
  loft(
    top,
    [
      [0.602, 0.223, 0.197],
      [0.697, 0.234, 0.224],
      [0.771, 0.237, 0.226],
      [0.891, 0.276, 0.243],
      [0.982, 0.264, 0.207],
      [1.071, 0.176, 0.151],
      [1.169, 0.099, 0.11],
    ],
    velvet,
    { sides: 38, steps: 4 },
  );
  ball(top, lace, 0, 0.901, 0.192, 0.153, 0.165, 0.075, 21);
  for (let j = 0; j < 3; j++) ball(top, fold, 0, 0.788 + j * 0.05, 0.274, 0.014, 0.014, 0.009, 8);
  bow(top, 0, 1.014, 0.27, fold, 0.662);
  ball(top, '#d6a55e', 0, 1.014, 0.332, 0.036, 0.04, 0.019, 14);
  ball(top, '#5395d2', 0, 1.014, 0.344, 0.025, 0.029, 0.016, 14);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++)
      ball(top, '#ffe4a8', s * 0.073, 0.706 + i * 0.035, 0.252, 0.014, 0.014, 0.011, 9);
  }
  for (const side of [-1, 1]) {
    pipe(
      top,
      lace,
      [
        [0.18 * side, 0.669, 0.151],
        [0.181 * side, 0.772, 0.159],
        [0.19 * side, 0.957, 0.16],
        [0.21 * side, 1.044, 0.051],
      ],
      [0.021, 0.026, 0.03, 0.021],
      13,
      8,
    );
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      ball(
        top,
        lace,
        side * (0.204 + 0.009 * cos(i)),
        0.81 + 0.048 * i,
        0.16 - 0.011 * i,
        0.031,
        0.035,
        0.032,
        11,
      );
  }
  bake(top);
  const arms = [-1, 1].map((s) => {
    const arm = group(g, 0.217 * s, 0.926, 0.032);
    const puff = ball(arm, velvet, 0.086 * s, -0.049, 0.044, 0.141, 0.155, 0.147, 16);
    puff.rotation.z = s * 0.429;
    pipe(
      arm,
      velvet,
      [
        [0.062 * s, -0.081, 0.052],
        [0.137 * s, -0.149, 0.113],
        [0.151 * s, -0.232, 0.16],
        [0.134 * s, -0.304, 0.216],
      ],
      [0.097, 0.103, 0.095, 0.089],
      15,
      9,
    );
    const wrist = group(arm, 0.131 * s, -0.283, 0.19);
    wrist.rotation.x = -0.824;
    ring(wrist, lace, 0, 0, 0, 0.09, 0.026, 21);
    for (let j = 0; j < 8; j++)
      ball(wrist, lace, 0.086 * sin(j * 0.785), -0.02, 0.086 * cos(j * 0.785), 0.034, 0.04, 0.033, 8);
    const hand = group(arm, 0.119 * s, -0.331, 0.257);
    const grip = group(hand);
    ball(grip, skin, 0, 0, 0, 0.076, 0.078, 0.067, 17);
    for (let i = -1; i <= 1; i++) {
      ball(grip, skin, -s * 0.04, i * 0.039, 0.046, 0.055 - abs(i) * 0.006, 0.026, 0.029, 13).rotation.z =
        -0.074 * i * s;
    }
    ball(grip, skin, -s * 0.058, 0.041, 0.005, 0.034, 0.048, 0.038, 14).rotation.z = 0.5 * s;
    bake(grip);
    bake(arm, true, new Set([grip]));
    return { arm, hand, grip };
  });
  const dish = bowl(arms[1].hand),
    spoon = ladle(arms[0].hand);
  dish.position.set(-0.229, 0.099, 0.132);
  dish.name = 'bowl';
  spoon.name = 'spoon';
  const rot = new T.Quaternion(),
    pose = new T.Euler();
  const [left, right] = arms;
  const arm = left.arm,
    shaft = vec(0.251, 0.255, 0.046),
    radius = left.hand.position.length();
  const neutral = left.hand.position.clone().normalize(),
    axis = shaft.clone().normalize();
  const resting = vec(-0.165, -0.405, 0.082).normalize(),
    high = vec(-0.153, 0.137, 0.421).normalize();
  const dir = vec(),
    perp = vec(),
    target = vec(),
    wrist = vec(),
    aim = vec();
  return ({ act, t, step, elapsed }) => {
    const tap = tapPressure(elapsed) * act;
    const holding = smooth(act / 0.82);
    for (const [i, { grip }] of arms.entries()) {
      const sign = i ? 1 : -1;
      grip.rotation.set(0.123 * (1 - holding), 0.41 * sign * (1 - holding), 1.078 * sign * (1 - holding));
    }
    dish.visible = spoon.visible = act > 0.001;
    dish.scale.setScalar(holding);
    spoon.scale.setScalar(holding);
    right.arm.rotation.set(
      mix(0.453 + 0.252 * step, -0.251, holding),
      mix(0.044, -0.16, holding),
      0.084,
      'YXZ',
    );
    const bowlPose = rot.setFromEuler(
      pose.set(0.173 + 0.061 * tap - 0.059 * step, 0.11, 0.067 * step + 0.037 * tap),
    );
    dish.quaternion.copy(right.arm.quaternion).invert().multiply(bowlPose);

    // Two-link reach from the shoulder to the near side of the moving rim.
    // Wrist lies on the intersection of the reach sphere and the spoon-tip sphere.
    target.set(-0.236, 0.054, 0.076).applyQuaternion(bowlPose);
    target
      .add(wrist.copy(dish.position).add(right.hand.position).applyQuaternion(right.arm.quaternion))
      .add(right.arm.position);
    dir.copy(target).sub(arm.position);
    const distance = dir.length();
    dir.normalize();
    const chord = (radius * radius - shaft.lengthSq() + distance * distance) / (2 * distance);
    perp.set(-1, 0.77, 0.25);
    perp.addScaledVector(dir, -perp.dot(dir)).normalize();
    const side = Math.sqrt(max(0, radius * radius - chord * chord));
    const touch = dir.multiplyScalar(chord).addScaledVector(perp, side).normalize();
    wrist.copy(resting);
    wrist.z += step * 0.271;
    wrist.lerp(high, holding).lerp(touch, tap).normalize();
    arm.quaternion.setFromUnitVectors(neutral, wrist);
    aim.set(-0.009, 1, 0.044).lerp(dir.set(-0.16, 0.977, 0.283), act);
    dir.copy(target).sub(arm.position).addScaledVector(wrist, -radius).normalize();
    aim.lerp(dir, tap).normalize();
    spoon.quaternion.copy(arm.quaternion).invert().multiply(rot.setFromUnitVectors(axis, aim));
  };
}

// CSS's Y axis points down, the local model's Y axis up. Inverse view
// rotations place each group of pips on the same side as the main dice.
export const dieRotations = DIE_VIEWS.map(([rx, ry]) =>
  new T.Quaternion().setFromEuler(new T.Euler((rx * pi) / 180, (-ry * pi) / 180, 0)),
);
const dieDisplays = dieRotations.map((q) => q.clone().invert());
function bonusCube(parent) {
  const die = group(parent);
  die.name = 'bonus-die';
  cube(die, lace, 0, 0, 0, 0.319, 0.319, 0.319, 0.054, 3);
  for (const [i, arr] of DIE_PIPS.entries()) {
    const g = group(die);
    g.quaternion.copy(dieRotations[i]);
    for (const j of arr)
      ball(g, black, ((j % 3) - 1) * 0.087, (1 - Math.floor(j / 3)) * 0.087, 0.156, 0.027, 0.027, 0.005, 9);
  }
  bake(die);
  return die;
}
// Lift the die from the tip of the flipper, let go, then catch it with a
// short give in the shoulder. No random draws during the reveal.
function tossDie(parent, wing) {
  wing.name = 'throwing-wing';
  const die = bonusCube(parent);
  const axis = vec(0.617, 0.759, 0.239).normalize();
  const grip = vec(-0.301, -0.555, 0.074);
  const up = 1.794;
  const ready = grip
    .clone()
    .applyAxisAngle(vec(0, 0, 1), -up)
    .add(wing.position);
  const rest = new T.Quaternion().setFromEuler(new T.Euler(-0.098, 0.091, 0.078));
  return ({ elapsed: t, face, step, act }) => {
    if (act <= 0) {
      die.visible = false;
      die.scale.setScalar(0);
      return;
    }
    const rise = smooth((t - 0.051) / (TOSS.start - 0.051)) * smooth((2.048 - t) / 0.349);
    const u = clamp((t - TOSS.start) / (TOSS.catch - TOSS.start));
    const flight = 4 * u * (1 - u);
    const absorb = clamp((t - TOSS.catch) / 0.22);
    const give = 0.192 * sin(pi * absorb) * (1 - absorb);
    wing.rotation.z = -rise * up + give + 0.188 * flight;
    wing.rotation.x = step * 0.425 * (1 - rise);
    const scale = smooth((rise - 0.33) / 0.614);
    die.visible = scale > 0.005;
    if (!die.visible) {
      die.scale.setScalar(0);
      return;
    }
    die.scale.setScalar(scale);
    if (flight > 0) die.position.copy(ready);
    else die.position.copy(grip).applyEuler(wing.rotation).add(wing.position);
    die.position.x -= 0.061;
    die.position.z += 0.056 + 0.046 * u;
    // The tapered end of the flipper is rounder just below the thumb.
    const palm = 0.074 + 0.004 * u + (0.069 - 0.034 * u) * scale * (1 - scale);
    die.position.y += palm + scale * 0.179 + flight * TOSS.rise;
    die.quaternion
      .setFromAxisAngle(axis, TAU * 2 * u)
      .multiply(rest)
      .multiply(dieDisplays[face - 1] || dieDisplays[5]);
  };
}
function flippers(parent) {
  const coat = loft(
    parent,
    [
      [0.105, 0, 0],
      [0.111, 0.079, 0.091],
      [0.14, 0.298, 0.257],
      [0.236, 0.417, 0.331],
      [0.414, 0.478, 0.409, 0.023],
      [0.637, 0.434, 0.383, 0.046],
      [0.822, 0.367, 0.333, 0.018],
      [0.978, 0.306, 0.28],
      [1.081, 0.017, 0.013],
    ],
    panel,
    { sides: 56, steps: 6 },
  );
  coat.body.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 bib;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n bib=position;');
    shader.fragmentShader =
      'varying vec3 bib;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
       #include <color_fragment>
       float dist=length(vec2(bib.x/(.301-.42*(bib.y-.34)*(bib.y-.34)),(bib.y-.524)/.398));
       float bibArea=step(0.,bib.z)*(1.-smoothstep(.993,1.008,dist));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.976,.943,.988),bibArea);
    `,
      );
  };
  const wings = [];
  for (const s of [-1, 1]) {
    const g = group(parent, 0.324 * s, 0.89, 0.003);
    sweep(
      g,
      [
        [-0.015, 0.023, -0.025, 0.064, 0.084, 0],
        [0.071, -0.078, -0.022, 0.127, 0.137, 0],
        [0.161, -0.226, 0.004, 0.151, 0.166, 0.073],
        [0.235, -0.402, 0.038, 0.142, 0.134, 0.09],
        [0.292, -0.535, 0.062, 0.109, 0.111, 0.109],
        [0.326, -0.601, 0.084, 0.064, 0.076, 0.147],
        [0.329, -0.629, 0.097, 0.001, 0.001, 0.149],
      ],
      '#302932',
      '#4d4448',
      { s, groove: 0.002, sides: 28, steps: 6, shine: 0.039 },
    );
    bake(g);
    wings.push(g);
  }
  const collar = group(parent, 0, 0.925, 0.017);
  ring(collar, '#2b262e', 0, 0.009, 0, 0.329, 0.043, 38);
  const clasp = group(collar, -0.003, 0.003, 0.357);
  for (const s of [-1, 1]) {
    const button = torus(clasp, '#b6aa9c', s * 0.099, 0.009, -0.027, 0.039, 0.014, 20);
    button.rotation.y = s * 0.258;
    ball(clasp, '#584c48', s * 0.099, 0.009, -0.038, 0.033, 0.031, 0.016, 11);
  }
  pipe(
    clasp,
    '#c2b7ad',
    [
      [-0.113, 0.014, -0.021],
      [-0.079, 0.021, 0.021],
      [0.012, -0.012, 0.046],
      [0.061, 0.019, 0.024],
      [0.099, 0.011, 0.002],
    ],
    0.018,
    21,
    9,
  );
  const clip = group(clasp, 0.031, -0.053, 0.043);
  clip.rotation.order = 'YXZ';
  clip.rotation.x = -0.562;
  clip.rotation.z = -0.687;
  pipe(
    clip,
    '#d2c5b7',
    [
      [0.068, 0.013, 0.004],
      [-0.086, 0.012, 0.002],
      [-0.114, 0.0, 0.008],
      [-0.11, -0.019, 0.009],
      [-0.073, -0.028, 0.009],
      [0.108, -0.027, 0.012],
      [0.138, 0.002, 0.016],
      [0.127, 0.035, 0.018],
      [0.091, 0.048, 0.016],
      [-0.101, 0.05, 0.009],
      [-0.153, 0.041, 0.001],
      [-0.162, -0.001, 0.005],
      [-0.13, -0.045, 0.002],
      [-0.053, -0.047, 0.001],
    ],
    0.013,
    53,
    10,
  );
  bake(collar, true, new Set([clip]));
  bake(clip);
  const tail = group(parent, 0, 0.32, -0.298);
  sweep(
    tail,
    [
      [0, 0.019, 0, 0.146, 0.172, 0],
      [0, -0.029, -0.121, 0.164, 0.163, 0],
      [0.044, -0.092, -0.303, 0.133, 0.128, 0],
      [0.101, -0.117, -0.451, 0.113, 0.073, 0.051],
      [0.161, -0.127, -0.561, 0.072, 0.046, 0.124],
      [0.207, -0.119, -0.617, 0.002, 0.002, 0.163],
    ],
    '#35303a',
    '#474043',
    { groove: 0.002, shine: 0.022, sides: 22 },
  );
  bake(tail);
  const throwBonus = tossDie(parent, wings[0]);
  return (pose) => {
    const { t, step, act } = pose;
    tail.rotation.y = 0.128 + 0.162 * sin(3.312 * t) + 0.18 * step;
    clip.rotation.z = -0.687 + 0.091 * sin(t * 3.67) + 0.135 * step;
    clip.rotation.x = -0.562 - 0.084 * act;
    tail.rotation.z = 0.122 * act;
    for (const [i, w] of wings.entries()) {
      const sign = i ? 1 : -1;
      w.rotation.z = sign * (act * 1.804 + 0.037 * sin(t * 3.172));
      w.rotation.x = step * sign * 0.433;
    }
    throwBonus(pose);
  };
}

export function costumed(parent, whale) {
  const { joint: hips, content } = hinge(parent, 0, 0.395, 0);
  const head = group(content, 0, whale ? 1.406 : 1.331, 0.019);
  if (whale) head.scale.x = 1.032;
  const face = portrait(group(head, 0, whale ? 0 : 0.007, whale ? 0.018 : 0.042), whale),
    hair = whale ? tideHair(head) : bobHair(head),
    hat = whale ? bonnet(head) : hood(head);
  const body = whale ? feast(content) : flippers(content);
  const cloth = whale ? skirt(content) : null;
  const tail = whale ? whaleTail(content) : null;
  const walk = legs(parent, {
    spread: whale ? 0.183 : 0.232,
    width: whale ? 0.82 : 0.987,
    style: whale ? 'mary-jane' : 'flipper',
    height: 0.307,
    coat: whale ? lace : butter,
    sole: whale ? fold : butter,
  });
  return (pose) => {
    const { t, act, bounce, step } = pose;
    const gaze = whale
      ? 0
      : act * smooth((pose.elapsed - 0.26) / 0.41) * smooth((1.52 - pose.elapsed) / 0.41);
    const kick = !whale ? (0.84 - 0.16 * cos(8.08 * pose.elapsed)) * act : 0;
    hips.position.y = 0.395 + bounce + 0.013 * sin(2.72 * t) + 0.057 * kick;
    hips.rotation.set(
      0.056 * pose.walk + 0.017 * cos(t * 2.74),
      0.091 * step,
      -0.031 * step - (whale ? 0.047 : 0.116) * act,
    );
    head.rotation.set(
      -0.142 * (pose.lookUp || 0) +
        0.032 * sin(3 * t) +
        0.035 * pose.walk +
        0.051 * act * cos(pose.elapsed * 12.82) -
        0.124 * gaze,
      0.071 * sin(1.961 * t) + 0.119 * act - 0.281 * gaze,
      -0.032 * sin(t * 2.783) + 0.034 * step + (whale ? 0.096 : -0.134) * act,
      'YXZ',
    );
    face(pose);
    hair(pose);
    hat(pose);
    body(pose);
    cloth?.(pose);
    tail?.(pose);
    walk(pose, { kick, lower: -bounce - 0.057 * kick });
  };
}
