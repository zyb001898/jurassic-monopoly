import { T, TAU, sin, cos, vec, group, mesh, surface, bake, mix, smooth, cube } from './kit.js';
import { loft } from './craft.js';

// A sweep follows the direction of the comb, with a separate width and depth
// at each station. Profiles can turn at the tips without a pinched hairline.
// Stations are x, y, z, half width, half thickness and rotation around Y.
export function sweep(
  parent,
  rows,
  dark,
  light,
  {
    s = 1,
    steps = 5,
    sides = 20,
    shine = 0.15,
    groove = 0.02,
    fall = 0.49,
    vertical = false,
    silk = 0,
  } = {},
) {
  const axis = new T.CatmullRomCurve3(
    rows.map(([x, y, z]) => vec(x * s, y, z)),
    false,
    'catmullrom',
    0.487,
  );
  const gauge = new T.CatmullRomCurve3(
    rows.map(([, , , r, d, a]) => vec(r, d, a || 0)),
    false,
    'catmullrom',
    0.398,
  );
  const v = [],
    tri = [],
    col = [],
    a = new T.Color(dark),
    b = new T.Color(light),
    paint = new T.Color();
  const n = (rows.length - 1) * steps;
  const u = vec(),
    w = vec(),
    tangent = vec(),
    p = vec(),
    q = vec(),
    point = vec();
  for (let j = 0; j <= n; j++) {
    const t = j / n;
    axis.getPoint(t, p);
    gauge.getPoint(t, q);
    // Tight waves use horizontal sections so the inner bend never folds
    // over itself. The tangent frames are appropriate for free curling tips.
    if (vertical) tangent.set(0, -1, 0);
    else axis.getTangent(t, tangent);
    // Reproject the preferred direction onto the normal plane at each section.
    // Keep it continuous as a curl approaches horizontal.
    const angle = q.z * s;
    u.set(cos(angle), 0, -sin(angle));
    if (Math.abs(tangent.dot(u)) > 0.977) u.set(0, tangent.x > 0 ? 1 : -1, 0);
    u.addScaledVector(tangent, -u.dot(tangent)).normalize();
    w.crossVectors(tangent, u).normalize();
    for (let i = 0; i < sides; i++) {
      const theta = (TAU * i) / sides;
      const ridge = sin(4 * theta + 2.114 * t);
      const radius = 1 + groove * ridge;
      point
        .copy(p)
        .addScaledVector(u, cos(theta) * radius * Math.max(0.0003, q.x))
        .addScaledVector(w, sin(theta) * radius * Math.max(0.0003, q.y));
      v.push(point.x, point.y, point.z);
      const flash = Math.exp(-(((t - fall + 0.044 * cos(theta)) / 0.148) ** 2));
      const arc =
        0.49 *
        shine *
        Math.exp(-(((p.y - 0.281 + 0.147 * Math.abs(p.x)) / 0.045) ** 2)) *
        smooth((point.z - 0.25) / 0.192);
      const value =
        0.965 + arc * 1.243 + groove * (1.87 * ridge + 0.624 * sin(11 * theta + t)) + shine * flash;
      paint
        .copy(a)
        .lerp(b, smooth((t - 0.226) / 0.667))
        .multiplyScalar(value);
      // Broken bands of reflected sky, combed along the hair and clipped
      // to the outward face. They stay attached to the swinging fringe.
      if (silk) {
        const x = point.x,
          y = point.y;
        const streak = smooth((sin(73 * x - 9 * y + 0.6 * sin(125 * x)) + 0.43) / 1.38);
        const height = y - (silk === 1 ? 0.267 - 0.35 * x * x : 0.153 - 0.127 * x * x);
        const ribbon = Math.exp(-(((height + 0.012 * sin(42 * x + 3.1)) / (0.013 + 0.018 * streak)) ** 2));
        const glint = ribbon * (0.12 + 0.88 * streak) * smooth((point.z - 0.268) / 0.136);
        paint.r += glint * (silk === 1 ? 0.094 : 0.035);
        paint.g += glint * (silk === 1 ? 0.111 : 0.029);
        paint.b += glint * (silk === 1 ? 0.153 : 0.026);
      }
      col.push(paint.r, paint.g, paint.b);
      const l = j * sides + i,
        r = j * sides + ((i + 1) % sides);
      if (j) tri.push(l - sides, r - sides, l, l, r - sides, r);
    }
  }
  return mesh(parent, surface(v, tri, null, col), '#ffffff');
}

const ink = '#394580',
  blue = '#51619e',
  ocean = '#344482',
  aqua = '#6d9ddb';
export function tideHair(head) {
  const skull = group(head),
    back = group(head),
    fringe = group(head);
  const roots = new T.Color('#3a447e'),
    ends = new T.Color('#4e75b3');
  const cap = loft(
    skull,
    [
      [-0.729, 0.013, 0.015, -0.343],
      [-0.666, 0.229, 0.136, -0.329],
      [-0.48, 0.353, 0.215, -0.303],
      [-0.274, 0.426, 0.284, -0.245],
      [-0.157, 0.462, 0.366, -0.145],
      [0.034, 0.477, 0.452, -0.048],
      [0.174, 0.468, 0.463, -0.019],
      [0.331, 0.403, 0.415, -0.007],
      [0.481, 0.274, 0.281, -0.011],
      [0.547, 0.144, 0.166, -0.006],
      [0.572, 0, 0, -0.004],
    ],
    (c, x, y, z, a) =>
      c
        .copy(roots)
        .lerp(ends, smooth((-y + 0.031) / 0.714))
        .multiplyScalar(0.986 + 0.023 * sin(17 * a + y)),
    { steps: 5, sides: 72 },
  );
  cap.body.material.shininess = 52;
  // A fan of distinct waves at the back. Every root starts below the cap,
  // every tip bends back under its neighbours at the nape.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = 0.079 + j * 0.153;
      const offset = 0.031 * sin(j * 2.5 + s) + (j === 0 ? 0.065 : 0);
      const z = 0.104 * j;
      sweep(
        back,
        [
          [0.423 * x, 0.381, -0.217, 0.059, 0.041, 0.37 * j],
          [x * 0.921, 0.173, -0.356 + 0.086 * j, 0.139, 0.094, 0.38 * j],
          [x * 0.991, -0.067, -0.457 + 0.081 * j, 0.149, 0.102, 0.332 * j],
          [x * 1.132, -0.273, -0.501 + 0.1 * j, 0.139, 0.106, 0.301 * j],
          [x * 0.782, -0.386 + offset, -0.551 + z, 0.126, 0.103, 0.251 * j],
          [x * 0.918, -0.495 + offset, -0.567 + z, 0.112, 0.092, 0.249 * j],
          [x + 0.061, -0.589 + offset, -0.558 + z, 0.091, 0.081, 0.245 * j],
          [x + 0.06, -0.678 + offset, -0.524 + z, 0.074, 0.06, 0.231 * j],
          [x + 0.021, -0.734 + offset, -0.49 + z, 0.045, 0.033, 0.227 * j],
          [x - 0.043, -0.761 + offset, -0.454 + z, 0.001, 0.001, 0.224 * j],
        ],
        ink,
        j === 1 ? '#688ecf' : '#547ab8',
        { s, shine: 0.113, groove: 0.016, vertical: true },
      );
    }
    // Part of the top layer rests over the roots, fanning out to each side.
    sweep(
      back,
      [
        [0.029, 0.43, -0.178, 0.035, 0.029, 0.331],
        [0.126, 0.223, -0.343, 0.138, 0.087, 0.351],
        [0.195, 0.062, -0.4, 0.162, 0.118, 0.392],
        [0.221, -0.084, -0.433, 0.149, 0.118, 0.417],
        [0.274, -0.204, -0.441, 0.124, 0.102, 0.492],
        [0.341, -0.276, -0.417, 0.089, 0.078, 0.507],
        [0.431, -0.312, -0.39, 0.048, 0.047, 0.488],
        [0.527, -0.293, -0.35, 0.003, 0.002, 0.409],
      ],
      '#36447f',
      '#526aa9',
      { s, shine: 0.24, groove: 0.012, vertical: true },
    );
    // Two face-framing layers come from the same parting, with one turned tip.
    sweep(
      skull,
      [
        [0.012, 0.542, 0.087, 0.04, 0.024, 0.06],
        [0.174, 0.465, 0.24, 0.109, 0.059, 0.493],
        [0.315, 0.313, 0.278, 0.152, 0.086, 0.741],
        [0.409, 0.081, 0.229, 0.132, 0.114, 1.021],
        [0.445, -0.123, 0.197, 0.101, 0.111, 0.89],
        [0.403, -0.244, 0.175, 0.077, 0.068, 0.708],
        [0.35, -0.288, 0.205, 0.032, 0.03, 0.424],
        [0.269, -0.279, 0.231, 0.001, 0.001, 0.418],
      ],
      ink,
      blue,
      { s, shine: 0.341, fall: 0.402 },
    );
    sweep(
      fringe,
      [
        [0.012, 0.557, 0.107, 0.012, 0.014, 0],
        [0.143, 0.506, 0.238, 0.092, 0.061, 0.292],
        [0.256, 0.394, 0.345, 0.126, 0.066, 0.526],
        [0.327, 0.234, 0.39, 0.116, 0.067, 0.692],
        [0.388, 0.066, 0.346, 0.089, 0.058, 0.826],
        [0.395, -0.071, 0.307, 0.073, 0.044, 0.823],
        [0.367, -0.17, 0.293, 0.044, 0.038, 0.727],
        [0.285, -0.203, 0.325, 0.001, 0.001, 0.731],
      ],
      '#384580',
      blue,
      { s, shine: 0.369, fall: 0.384, groove: 0.016, silk: 1, steps: 8, sides: 28 },
    );
  }
  const sides = [];
  for (const s of [-1, 1]) {
    const g = group(head);
    sides.push(g);
    sweep(
      g,
      [
        [0.214, 0.275, -0.187, 0.091, 0.081, 1.057],
        [0.392, 0.002, -0.207, 0.141, 0.132, 0.857],
        [0.422, -0.241, -0.196, 0.138, 0.142, 0.731],
        [0.523, -0.39, -0.168, 0.119, 0.107, 0.585],
        [0.606, -0.527, -0.14, 0.092, 0.076, 0.617],
        [0.589, -0.627, -0.112, 0.077, 0.069, 0.636],
        [0.536, -0.755, -0.076, 0.061, 0.052, 0.637],
        [0.566, -0.832, -0.031, 0.036, 0.031, 0.451],
        [0.618, -0.834, 0.0, 0.002, 0.002, 0.591],
      ],
      ocean,
      '#6296cf',
      { s },
    );
    sweep(
      g,
      [
        [0.311, 0.141, -0.172, 0.09, 0.09, 1.099],
        [0.41, -0.078, -0.067, 0.139, 0.128, 0.869],
        [0.451, -0.271, -0.036, 0.131, 0.12, 0.845],
        [0.567, -0.417, -0.027, 0.077, 0.061, 0.589],
        [0.636, -0.539, -0.002, 0.053, 0.052, 0.556],
        [0.625, -0.635, 0.013, 0.031, 0.039, 0.623],
        [0.553, -0.717, 0.052, 0.001, 0.001, 0.703],
      ],
      ocean,
      aqua,
      { s, shine: 0.127 },
    );
    sweep(
      g,
      [
        [0.396, 0.031, 0.113, 0.041, 0.037, 0.62],
        [0.434, -0.137, 0.093, 0.079, 0.094, 0.818],
        [0.419, -0.268, 0.161, 0.091, 0.067, 0.788],
        [0.339, -0.361, 0.251, 0.084, 0.061, 0.499],
        [0.303, -0.437, 0.321, 0.061, 0.043, 0.613],
        [0.315, -0.499, 0.344, 0.037, 0.032, 0.597],
        [0.27, -0.541, 0.362, 0.001, 0.001, 0.516],
      ],
      ink,
      '#72a4d9',
      { s, groove: 0.021 },
    );
  }
  // The part is off centre and overlaps the brow. Broad top strokes break
  // into a single tapered leaf with a second, much smaller point.
  sweep(
    fringe,
    [
      [-0.004, 0.551, 0.083, 0.011, 0.007, 0],
      [-0.153, 0.493, 0.256, 0.094, 0.055, -0.257],
      [-0.225, 0.366, 0.378, 0.102, 0.053, -0.422],
      [-0.249, 0.226, 0.426, 0.096, 0.043, -0.56],
      [-0.278, 0.121, 0.404, 0.044, 0.038, -0.681],
      [-0.293, 0.064, 0.391, 0.001, 0.001, -0.62],
    ],
    ink,
    '#465592',
    { shine: 0.293, silk: 1, steps: 9, sides: 28 },
  );
  sweep(
    fringe,
    [
      [0.003, 0.554, 0.105, 0.013, 0.012, 0],
      [0.114, 0.484, 0.244, 0.117, 0.071, 0.311],
      [0.163, 0.374, 0.387, 0.104, 0.047, 0.426],
      [0.19, 0.253, 0.453, 0.091, 0.059, 0.477],
      [0.226, 0.113, 0.422, 0.058, 0.031, 0.527],
      [0.286, 0.048, 0.414, 0.002, 0.001, 0.603],
    ],
    ink,
    blue,
    { shine: 0.284, silk: 1, steps: 9, sides: 28 },
  );
  sweep(
    fringe,
    [
      [-0.003, 0.551, 0.118, 0.015, 0.013, 0],
      [0.054, 0.486, 0.286, 0.082, 0.059, 0.32],
      [0.074, 0.349, 0.423, 0.099, 0.051, 0.33],
      [0.092, 0.207, 0.479, 0.077, 0.043, 0.373],
      [0.029, 0.066, 0.485, 0.047, 0.041, 0.271],
      [-0.039, 0.002, 0.486, 0.002, 0.002, 0.142],
    ],
    ink,
    '#4b5996',
    { shine: 0.313, groove: 0.012, silk: 1, steps: 9, sides: 28 },
  );
  sweep(
    fringe,
    [
      [-0.019, 0.55, 0.113, 0.007, 0.006, 0],
      [-0.066, 0.491, 0.281, 0.107, 0.074, -0.223],
      [-0.068, 0.358, 0.431, 0.133, 0.061, -0.078],
      [-0.056, 0.247, 0.486, 0.128, 0.071, -0.092],
      [-0.048, 0.117, 0.505, 0.094, 0.046, -0.064],
      [0.004, 0.042, 0.517, 0.046, 0.03, 0.05],
      [0.067, 0.007, 0.515, 0.004, 0.002, 0.212],
    ],
    ink,
    '#525f9b',
    { shine: 0.376, groove: 0.012, fall: 0.476, silk: 1, steps: 10, sides: 30 },
  );
  for (const q of [back, skull, fringe, ...sides]) bake(q);
  return ({ t, step, act }) => {
    for (const [i, q] of sides.entries()) {
      q.rotation.z = (i ? 1 : -1) * (0.023 * sin(t * 2.228 + i * 0.357) + 0.024 * act) + 0.038 * step;
      q.rotation.x = 0.046 * step + 0.017 * sin(2.31 * t);
    }
    fringe.rotation.z = 0.012 * sin(t * 3.17) + 0.014 * step;
    back.rotation.x = 0.037 * sin(t * 2.68) + 0.081 * step;
  };
}

const coal = '#29222a',
  chestnut = '#463835';
export function bobHair(head) {
  const bangs = group(head),
    temples = group(head);
  // Slightly bevel the blunt edge of each cut instead of tapering every lock.
  for (let j = -4; j <= 4; j++) {
    const x = j * 0.067,
      angle = x * 1.984;
    const lower = 0.027 + 0.016 * (j / 4) ** 4 + 0.0037 * sin(j * 2.372);
    const z = 0.509 - 1.1 * x * x;
    sweep(
      bangs,
      [
        [x * 0.66, 0.367, z - 0.168, 0.042, 0.036, 0.67 * angle],
        [x * 0.851, 0.284, z - 0.076, 0.056, 0.057, 0.82 * angle],
        [x * 0.984, 0.169, z - 0.011, 0.047, 0.043, 0.96 * angle],
        [x + 0.004, 0.091, z + 0.003, 0.044, 0.038, angle],
        [x + 0.005, lower + 0.012, z, 0.042, 0.026, angle],
        [x + 0.006, lower, z - 0.009, 0.037, 0.011, angle],
        [x + 0.007, lower + 0.005, z - 0.024, 0.005, 0.001, angle],
      ],
      coal,
      chestnut,
      { shine: 0.248, groove: 0.008, steps: 6, sides: 20, silk: 2 },
    );
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const a = i * 0.031;
      sweep(
        temples,
        [
          [0.121, 0.353, 0.217, 0.049, 0.041, 0.392],
          [0.271 + a, 0.206, 0.321 - a, 0.079, 0.068, 0.831],
          [0.336 + a, 0.052, 0.334 - a * 1.59, 0.067, 0.063, 0.859],
          [0.367 + a, -0.083, 0.312 - a * 1.73, 0.072, 0.064, 0.776],
          [0.352 + a, -0.233, 0.28 - a * 1.58, 0.07, 0.055, 0.872],
          [0.304 + a, -0.31 - a * 0.387, 0.25 - a * 1.64, 0.044, 0.031, 0.823],
          [0.263 + a, -0.354 - a * 0.136, 0.26 - a * 1.37, 0.001, 0.001, 0.92],
        ],
        coal,
        i === 2 ? '#30282b' : chestnut,
        { s, shine: 0.168, groove: 0.013 },
      );
    }
  }
  const clip = group(temples, -0.367, 0.161, 0.378);
  clip.rotation.y = -0.684;
  for (const [x, y, l, a] of [
    [-0.041, 0.0, 0.088, 0.621],
    [-0.036, -0.026, 0.078, 0.941],
    [0, 0, 0.18, -0.942],
  ]) {
    cube(clip, '#89bede', x, y, x === 0 ? 0.025 : 0, l, 0.032, 0.024, 0.011, 3).rotation.z = a;
  }
  bake(temples);
  bake(bangs);
  return ({ t, step, act }) => {
    temples.rotation.z = 0.016 * step + 0.008 * sin(t * 3.742);
    bangs.rotation.x = -0.011 * act - 0.006 * step;
  };
}
