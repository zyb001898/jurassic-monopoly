import {
  T,
  pi,
  world,
  group,
  ball,
  cyl,
  rod,
  pipe,
  ring,
  cube,
  mesh,
  sin,
  cos,
  vec,
  abs,
  bake,
  mark,
  glow,
  luminous,
  motions,
  fixed,
  ao,
  plaque,
} from './kit.js';
import { archway, balustrade, lagoonGlass, skylight } from './joinery.js';
const wood = '#85472c',
  cedar = '#ae6439',
  pine = '#154d43',
  gold = '#ffbf54',
  ivory = '#ffe0a0',
  rope = '#e6b672';
const brass = luminous('#ffc349', '#ffbf44', 0.13),
  lamp = luminous('#ffe68b', '#ffb12e', 0.36);
function light(p, x, y, z, s = 1) {
  const g = group(p, x, y, z);
  g.scale.setScalar(s);
  cyl(g, wood, 0, 0.34, 0, 0.055, 0.084, 0.68, 10);
  for (let h of [0.609, 0.717, 1.062]) cyl(g, pine, 0, h, 0, 0.159, 0.16, 0.061, 8);
  cyl(g, lamp, 0, 0.879, 0, 0.135, 0.116, 0.334, 8);
  cyl(g, pine, 0, 1.153, 0, 0.038, 0.216, 0.161, 8);
  ball(g, brass, 0, 1.229, 0, 0.05);
  glow(g, 0, 0.91, 0.079, 1.987, '#ff9c21', 1.313);
}
import { route, point } from './route.js';
import { venues } from './landscape.js';
import { stone, fronds, flowers } from './flora.js';
import { rand, torus } from './kit.js';
function gate(p) {
  for (const s of [-1, 1]) {
    cube(p, '#805040', s * 1.331, 1.48, 0, 0.401, 2.916, 0.52, 0.074);
    for (let j = 0; j < 3; j++)
      cube(
        p,
        j % 2 ? '#daa965' : '#be8450',
        s * 1.331,
        0.139 + j * 0.276,
        0,
        0.689 - j * 0.07,
        0.285,
        0.764 - j * 0.065,
        0.053,
      );
    for (let h of [1.017, 2.304, 2.646]) cube(p, '#623533', 1.331 * s, h, 0, 0.485, 0.139, 0.603, 0.022);
    for (let j = 0; j < 4; j++) cube(p, rope, s * 1.331, 2.097 + 0.043 * j, 0, 0.462, 0.038, 0.58, 0.009);
    rod(p, cedar, [s * 1.279, 1.884, 0], [s * 0.597, 2.782, 0], 0.123, 0.155);
    light(p, s * 1.331, 0.87, 0.44, 1.129);
    cube(p, wood, s * 1.331, 1.543, 0.304, 0.229, 0.122, 0.453, 0.013);
  }
  cube(p, wood, 0, 2.779, 0, 3.609, 0.456, 0.647, 0.088);
  for (let i = -1; i <= 1; i += 2)
    cube(p, cedar, 0, 3.227, 0.224 * i, 3.68, 0.16, 0.636, 0.069).rotation.x = i * 0.35;
  const sign = cube(p, pine, 0, 2.673, 0.352, 2.921, 0.786, 0.19, 0.092);
  cube(p, gold, 0, 2.673, 0.302, 3.027, 0.89, 0.183, 0.089);
  plaque(p, '梁 龙 湾', 0, 2.673, 0.458, 2.106, 0.673, '#fff5cf', 139);
  for (let s of [-1, 1])
    for (let j = 0; j < 2; j++) ball(p, brass, s * 1.263, 2.47 + 0.4 * j, 0.452, 0.048, 0.048, 0.024);
  const emblem = group(p, 0, 3.354, 0.732);
  for (let [r, c, z] of [
    [0.429, wood, 0],
    [0.386, gold, 0.065],
    [0.321, pine, 0.121],
  ])
    cyl(emblem, c, 0, 0, z, r, r, 0.101, 32).rotation.x = pi / 2;
  ball(emblem, ivory, 0, -0.071, 0.179, 0.137, 0.097, 0.031);
  for (let i = -1; i <= 1; i++)
    ball(emblem, ivory, i * 0.148, 0.104 - 0.059 * abs(i), 0.179, 0.058, 0.083, 0.029).rotation.z =
      -i * 0.495;
  ao(p, 0, 0.023, 0, 4.1, 1.73);
}
function station(lodge, id) {
  cube(lodge, wood, 0, 0.34, 0, 3.295, 0.513, 2.677, 0.116);
  for (let i = -6; i <= 6; i++)
    cube(lodge, i % 2 ? '#d69152' : '#e3aa62', 0.249 * i, 0.649, 0, 0.234, 0.123, 2.762, 0.021);
  cube(lodge, '#f6be69', 0, 1.668, -0.225, 2.543, 2.043, 1.883, 0.121);
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.803;
    cube(lodge, wood, x, 1.687, 0.741, 0.72, 1.384, 0.145, 0.028);
    cube(lodge, i ? lamp : pine, x, 1.68, 0.829, 0.599, 1.155, 0.06, 0.026);
    if (i) {
      cube(lodge, wood, x, 1.68, 0.882, 0.038, 1.226, 0.041);
      cube(lodge, wood, x, 1.791, 0.879, 0.646, 0.059, 0.068);
      glow(lodge, x, 1.663, 0.937, 1.883, '#ff9c2d', 0.698);
    }
  }
  for (let i of [-1, 1]) {
    cube(lodge, wood, i * 1.325, 1.716, 1.131, 0.168, 2.17, 0.186, 0.026);
    cube(lodge, wood, 0, 2.91, i * 0.587, 3.326, 0.243, 1.627, 0.054).rotation.x = i * 0.473;
    for (let k = 0; k < 13; k++) {
      cube(
        lodge,
        k % 2 ? '#d84620' : '#f05c27',
        -1.554 + k * 0.259,
        3.009,
        i * 0.607,
        0.28,
        0.221,
        1.621,
        0.093,
      ).rotation.x = i * 0.473;
    }
  }
  cube(lodge, '#ff9741', 0, 3.365, 0, 3.492, 0.201, 0.264, 0.09);
  cube(lodge, pine, 0, 2.381, 1.419, 1.875, 0.467, 0.104, 0.046);
  plaque(lodge, id === 9 ? '西 索 道' : '东 索 道', 0, 2.381, 1.48, 1.596, 0.42, '#fff7d6', 138);
  for (let k = 0; k < 4; k++)
    cube(lodge, cedar, 0, 0.552 - 0.117 * k, 1.44 + 0.212 * k, 1.34, 0.138, 0.257, 0.039);
  for (let j = 0; j < 6; j++) ball(lodge, brass, (j - 2.5) * 0.51, 2.548, 1.243, 0.066);
  ao(lodge, 0, 0.061, 0, 4.8, 4.7, 0.53);
}
function ropeway() {
  const a = venues.find((v) => v.id === 27),
    b = venues.find((v) => v.id === 9);
  const rail = (u) => [a.x + (b.x - a.x) * u, 5.76 + u * 0.64 + 3.128 * sin(pi * u), a.z + (b.z - a.z) * u];
  for (let u of [0, 0.224, 0.669, 1]) {
    let [x, y, z] = rail(u);
    for (let i of [-1, 1])
      rod(fixed, pine, [x + i * 0.696, 0.41, z], [x + i * 0.183, y, z], 0.133, 0.093, 9);
    cube(fixed, cedar, x, y, z, 0.488, 0.213, 1.116, 0.046);
    for (let i of [-1, 1])
      cyl(fixed, '#374446', x, y, z + i * 0.361, 0.19, 0.19, 0.188, 20).rotation.x = pi / 2;
  }
  for (const j of [-1, 1]) {
    const line = (u) => {
      let [x, y, z] = rail(u);
      return [x, y + 0.082, z + j * 0.363];
    };
    pipe(
      fixed,
      '#364849',
      Array.from({ length: 12 }, (_, i) => line(i / 11)),
      0.031,
      35,
      8,
    );
    const g = mark(group(), 'cable'),
      c = j === 1 ? '#ff9e18' : '#ef593b';
    cyl(g, '#264448', 0, -0.226, 0, 0.031, 0.038, 0.482);
    cube(g, wood, 0, -0.044, 0, 0.239, 0.099, 0.109, 0.02);
    cube(g, c, 0, -0.948, 0, 1.185, 1.018, 0.861, 0.221, 3);
    cube(g, '#fff0c0', 0, -0.866, 0, 1.205, 0.606, 0.898, 0.111, 2);
    for (let s of [-1, 1]) {
      const glass = luminous('#245260', '#ffa43e', 0.035);
      for (let f of [-1, 1]) {
        cube(g, glass, s * 0.263, -0.859, f * 0.458, 0.463, 0.441, 0.051, 0.024);
        cube(g, '#87d2db', s * 0.263 - 0.129, -0.852, f * 0.487, 0.04, 0.333, 0.009).rotation.z = -0.33;
      }
      cube(g, glass, s * 0.602, -0.859, 0, 0.039, 0.441, 0.644, 0.018);
    }
    cube(g, c, 0, -0.46, 0, 1.276, 0.149, 0.966, 0.068);
    cube(g, pine, 0, -1.43, 0, 0.841, 0.129, 0.723, 0.059);
    ball(g, brass, 0, -1.281, 0.42, 0.063);
    glow(g, 0, -0.943, 0.446, 1.924, '#ffb530', 0.88);
    bake(g);
    motions.push((t) => {
      const u = 0.499 + 0.427 * sin(t * 0.139 + (j > 0 ? 0.232 : 3.86));
      g.position.set(...line(u));
      g.rotation.z = 0.033 * sin(2 * t + j);
      g.rotation.y = -0.41;
      g.scale.setScalar(1.24);
    });
  }
}

const glass = luminous('#8ad2da', '#ffad32', 0.045),
  honey = luminous('#ffd54b', '#ff9911', 0.35);
function sign(g, name, y, z, w = 2.01) {
  cube(g, wood, 0, y, z - 0.048, w + 0.121, 0.611, 0.129, 0.058);
  cube(g, gold, 0, y, z - 0.018, w + 0.065, 0.546, 0.106, 0.047);
  cube(g, pine, 0, y, z, w, 0.487, 0.104, 0.039);
  for (const side of [-1, 1]) {
    ball(g, gold, side * (w * 0.5 - 0.082), y, z + 0.058, 0.032, 0.032, 0.018, 8);
    cube(g, wood, side * w * 0.401, y + 0.125, z - 0.192, 0.084, 0.221, 0.304);
  }
  plaque(g, name, 0, y, z + 0.06, w * 0.849, 0.414, ivory, 130);
}
function tent(groupX, color) {
  const g = groupX;
  for (let s of [-1, 1]) {
    cube(g, color, s * 0.627, 0.747, 0, 0.112, 2.02, 2.199, 0.053).rotation.z = s * 0.72;
    rod(g, cedar, [s * 1.37, 0, 1.13], [0, 1.64, 1.13], 0.056, 0.05, 7);
  }
  let shape = new T.Shape();
  shape.moveTo(-1.32, 0);
  shape.lineTo(1.32, 0);
  shape.lineTo(0, 1.53);
  mesh(g, new T.ExtrudeGeometry(shape, { depth: 2.02, bevelEnabled: false }), ivory, 0, 0, -1);
  mesh(g, new T.ShapeGeometry(shape), pine, 0, 0, 1.03, 0.416, 0.66, 1);
  rod(g, wood, [0, 0.89, 0], [0, 2.38, 0], 0.033);
  cube(g, '#f44a28', 0.262, 2.167, 0, 0.557, 0.317, 0.041);
  light(g, -1.27, 0, 1.12, 0.82);
}
function hall(g, id) {
  const bank = id === 7,
    greenhouse = id === 10,
    hospital = id === 15,
    geo = id === 33;
  const col = bank
    ? '#f5bb38'
    : geo
      ? '#4d86c0'
      : greenhouse
        ? '#3bb891'
        : hospital
          ? '#ee4830'
          : '#925c48';
  for (let i = 0; i < 3; i++)
    cube(
      g,
      i % 2 ? '#bd8657' : '#ffdd9d',
      0,
      0.112 + i * 0.174,
      0,
      3.32 - 0.227 * i,
      0.205,
      2.578 - i * 0.22,
      0.037,
    );
  cube(g, greenhouse ? glass : ivory, 0, 1.368, -0.128, 2.61, 1.893, 1.794, 0.112);
  const moulding = bank ? '#bc8441' : greenhouse ? pine : wood;
  archway(g, 0, 1.184, 0.793, 0.791, 1.416, { frame: pine, door: true });
  for (let i of [-1, 1]) {
    archway(g, i * 0.85, 1.286, 0.792, 0.521, 1.04, {
      frame: moulding,
      light: skylight,
      bars: id === 30 ? 3 : 0,
    });
    const facade = group(g, i * 1.303, 1.311, -0.103);
    facade.rotation.y = i * pi * 0.5;
    for (const k of [-1, 1])
      archway(facade, k * 0.379, 0, 0, 0.573, 1.096, {
        frame: moulding,
        light: lagoonGlass,
        bars: id === 30 ? 3 : 0,
      });
    for (let j of [0.51, 1.237]) {
      cyl(g, bank ? '#fff7dd' : cedar, i * j, 1.335, 1.023, 0.085, 0.111, 1.898, 12);
      for (const y of [0.569, 0.736, 1.925, 2.087]) {
        cyl(g, bank ? '#f6cf78' : moulding, i * j, y, 1.023, 0.141, 0.154, 0.082, 12);
        cyl(g, ivory, i * j, y - 0.058, 1.023, 0.147, 0.147, 0.052, 12);
      }
    }
  }
  for (let j = -5; j <= 5; j++) cube(g, moulding, j * 0.259, 2.076, 1.038, 0.12, 0.212, 0.344, 0.016);
  cube(g, wood, 0, 2.133, 0, 3.026, 0.105, 2.406, 0.035);
  cube(g, col, 0, 2.308, 0, 3.103, 0.278, 2.479, 0.094);
  cube(g, ivory, 0, 2.49, 0, 2.875, 0.142, 2.29, 0.047);
  if (hospital) {
    // Isolated infirmary: a raised red cross and two roof terraces.
    balustrade(g, 0, 2.581, -0.996, 2.671, 0.263, 9, wood, ivory);
    for (const side of [-1, 1]) {
      balustrade(g, side * 1.023, 2.581, 0.914, 0.689, 0.263, 3, wood, ivory);
      cube(g, '#ffcec0', side * 0.912, 2.673, 0, 0.558, 0.255, 0.744, 0.072);
      cube(g, col, side * 0.912, 2.824, 0, 0.608, 0.127, 0.816, 0.044);
    }
    cyl(g, col, 0, 2.973, 0, 0.636, 0.636, 0.307, 36).rotation.x = pi / 2;
    cyl(g, '#fff8eb', 0, 2.973, 0, 0.56, 0.56, 0.356, 36).rotation.x = pi / 2;
    for (let s of [-1, 1]) {
      cube(g, col, 0, 2.973, 0.197 * s, 0.192, 0.686, 0.091);
      cube(g, col, 0, 2.973, 0.197 * s, 0.69, 0.193, 0.091);
    }
  } else if (bank || geo || greenhouse) {
    ball(g, greenhouse ? glass : col, 0, 2.548, 0, 1.108, 0.968, 1.06, 20);
    for (let j = 0; j < 5; j++)
      torus(g, greenhouse ? pine : gold, 0, 2.554, 0, 1.071, 0.032, 24).rotation.y = j * 0.628;
    ring(g, greenhouse ? pine : wood, 0, 2.601, 0, 1.102, 0.046);
    cyl(g, wood, 0, 3.533, 0, 0.173, 0.261, 0.116, 12);
    if (bank) {
      const coin = group(g, 0, 3.946, 0);
      cyl(coin, '#be6a22', 0, 0, 0, 0.422, 0.422, 0.132, 36).rotation.x = pi / 2;
      cyl(coin, gold, 0, 0, 0, 0.388, 0.388, 0.152, 36).rotation.x = pi / 2;
      for (const s of [-1, 1]) {
        torus(coin, '#ffed8f', 0, 0, s * 0.078, 0.346, 0.026);
        for (const k of [-1, 1]) {
          rod(coin, '#89462b', [k * 0.168, 0.209, s * 0.081], [0, -0.005, s * 0.081], 0.026, 0.034, 7);
          cube(coin, '#89462b', 0, k * 0.049 - 0.062, s * 0.081, 0.322, 0.042, 0.039);
        }
        cube(coin, '#89462b', 0, -0.114, s * 0.081, 0.057, 0.241, 0.047);
      }
    } else if (geo) {
      for (const j of [-1, 0, 1]) {
        const crystal = group(g, j * 0.057, 3.538, 0.034 * j);
        crystal.rotation.z = -j * 0.591;
        const h = j ? 0.41 : 0.654;
        cyl(crystal, j ? '#5ebaa7' : '#79cfe1', 0, h / 2, 0, 0.134, 0.141, h, 6);
        cyl(crystal, j ? '#98dfcf' : '#a7eefa', 0, h + 0.127, 0, 0.003, 0.134, 0.254, 6);
      }
    } else {
      cyl(g, wood, 0, 3.756, 0, 0.049, 0.077, 0.536, 8);
      for (const i of [-1, 1])
        ball(
          g,
          i < 0 ? '#49a05a' : '#a2c752',
          i * 0.177,
          3.903 + i * 0.078,
          0,
          0.142,
          0.316,
          0.086,
          13,
        ).rotation.z = -i * 0.722;
    }
  } else {
    for (let i = -3; i <= 3; i++) cube(g, cedar, i * 0.364, 2.77, 0, 0.235, 0.581, 0.204);
  }
  sign(g, route[id].name, 2.032, 1.213, 2.224);
}
function cottage(g, id) {
  const color =
    { 5: '#e04927', 21: '#ab5d38', 25: '#ffa823', 26: '#0c8b78', 3: '#e55426', 19: '#4297b3' }[id] || cedar;
  cube(g, wood, 0, 0.092, 0, 3.14, 0.227, 2.69, 0.065);
  cube(g, id === 26 ? '#cf8a4d' : '#ffe3a4', 0, 0.954, 0, 2.49, 1.652, 1.91, 0.094);
  for (let s of [-1, 1]) {
    cube(g, pine, s * 0.837, 1.056, 0.992, 0.602, 0.837, 0.133, 0.034);
    cube(g, glass, s * 0.837, 1.056, 1.074, 0.471, 0.68, 0.071, 0.024);
    cube(g, wood, s * 0.837, 1.056, 1.119, 0.051, 0.704, 0.077);
    cube(g, glass, s * 1.262, 1.056, 0, 0.102, 0.66, 1.266);
    cube(g, color, 0, 2.123, 0.62 * s, 3.083, 0.204, 1.608, 0.061).rotation.x = s * 0.58;
  }
  archway(g, 0, 0.869, 0.991, 0.786, 1.31, { door: true, frame: wood });
  // Ridge cap and rows of ceramic roofing tiles, perpendicular to the ridge.
  for (const s of [-1, 1]) {
    for (let j = -6; j <= 6; j++)
      rod(g, j % 2 ? color : cedar, [j * 0.239, 2.627, 0], [j * 0.239, 1.79, s * 1.282], 0.044, 0.055, 8);
    for (const j of [-1, 1]) cube(g, wood, s * 1.306, 1.047, j * 0.227, 0.059, 0.675, 0.049);
    cube(g, cedar, s * 0.834, 0.587, 1.127, 0.726, 0.14, 0.308, 0.034);
    for (let j = -2; j <= 2; j++) {
      const x = s * 0.838 + j * 0.117;
      ball(g, '#5b903d', x, 0.72, 1.132, 0.094, 0.116 + abs(j % 2) * 0.035, 0.116, 9);
      ball(g, j % 2 ? '#fc7751' : gold, x, 0.775, 1.236, 0.043, 0.048, 0.043, 7);
    }
  }
  rod(g, wood, [-1.604, 2.663, 0], [1.604, 2.663, 0], 0.086, 0.086, 10);
  cube(g, wood, 0.93, 3.032, -0.303, 0.457, 0.112, 0.494, 0.034);
  cube(g, wood, 0.93, 2.55, -0.303, 0.338, 0.956, 0.416, 0.035);
  if (id === 21 || id === 5 || id === 25) {
    for (let i = -4; i <= 4; i++) {
      const awning = i % 2 ? ivory : color;
      cube(g, awning, i * 0.306, 1.666, 1.26, 0.312, 0.114, 0.83, 0.035).rotation.x = 0.214;
      ball(g, awning, i * 0.306, 1.562, 1.637, 0.155, 0.129, 0.06, 12);
    }
    if (id === 21) {
      cyl(g, ivory, 0, 2.873, 0, 0.484, 0.354, 0.59, 21);
      ring(g, ivory, 0, 2.573, 0, 0.577, 0.06);
      torus(g, ivory, 0.429, 2.941, 0.023, 0.186, 0.044);
      ring(g, ivory, 0, 3.157, 0, 0.466, 0.039);
      cyl(g, '#69381f', 0, 3.169, 0, 0.426, 0.421, 0.016, 30);
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.181;
        pipe(
          g,
          '#fff2d5',
          [
            [x, 3.181, 0],
            [x + 0.063, 3.304, 0],
            [x - 0.044, 3.442, 0],
            [x + 0.04, 3.584 + (i ? 0 : 0.149), 0],
          ],
          [0.013, 0.038, 0.028, 0.003],
          13,
          6,
        );
      }
    }
    if (id === 5) {
      ball(g, '#e8963e', 0, 2.771, 0, 0.645, 0.269, 0.621);
      for (let j = 1; j <= 14; j++) {
        const u = j * 2.4,
          r = 0.529 * Math.sqrt(j / 15);
        const h = 2.771 + 0.269 * Math.sqrt(1 - (r * r) / 0.386);
        ball(g, ivory, r * cos(u), h, r * sin(u), 0.039, 0.018, 0.061, 7).rotation.y = u;
      }
      for (let j = 0; j < 3; j++)
        cyl(g, ['#ffd25d', '#75a92b', '#803417'][j], 0, 2.634 - j * 0.108, 0, 0.667, 0.665, 0.11);
    }
  }
  sign(g, route[id].name, 2.066, 1.249, 2.167);
  light(g, -1.29, 0.07, 1.241, 0.797);
}
function lookout(g, col) {
  for (let s of [-1, 1])
    for (let k of [-1, 1])
      rod(g, cedar, [0.883 * s, 0, k * 0.875], [s * 0.615, 2.72, k * 0.617], 0.102, 0.073, 7);
  for (let s of [-1, 1]) rod(g, wood, [-0.702, 0.34, 0.766 * s], [0.739, 2.5, 0.656 * s], 0.066);
  cube(g, wood, 0, 2.551, 0, 2.189, 0.212, 2.189, 0.051);
  cyl(g, glass, 0, 3.211, 0, 0.844, 0.816, 1.148, 8);
  cyl(g, col, 0, 4.031, 0, 0.087, 1.575, 0.997, 6);
  ball(g, gold, 0, 4.656, 0, 0.152);
}
function fossil(g) {
  const bone = '#ffedc8';
  for (let j = -3; j <= 3; j++) {
    let s = 1.084 - 0.053 * j * j;
    for (let d of [-1, 1])
      pipe(
        g,
        bone,
        [
          [j * 0.381, 0.165, 0],
          [j * 0.382, 1 * s, d * 0.806 * s],
          [j * 0.383, 1.852 * s, d * 0.924 * s],
          [j * 0.371, 2.439 * s, d * 0.48 * s],
        ],
        [0.103, 0.081, 0.072, 0.022],
        10,
        6,
      );
    ball(g, bone, j * 0.42, 0.255, 0, 0.227, 0.21, 0.249, 9);
  }
}
function boat(g) {
  cube(g, cedar, 0, 0.081, 0, 2.022, 0.381, 0.981, 0.177);
  cyl(g, wood, 0, 1.343, 0, 0.041, 0.063, 2.615);
  for (let k = 0; k < 2; k++) {
    let shape = new T.Shape();
    shape.moveTo(0.051, 0.51);
    shape.lineTo(k ? -0.82 : 0.86, 0.51);
    shape.lineTo(0.045, 2.25 - k * 0.71);
    const m = mesh(
      g,
      new T.ExtrudeGeometry(shape, { bevelEnabled: false, depth: 0.046 }),
      k ? '#e95332' : '#fff2d1',
    );
  }
  cube(g, '#ff6227', 0.231, 2.567, 0, 0.424, 0.212, 0.05);
}
function dock(g) {
  for (let k = 0; k < 14; k++)
    cube(g, k % 2 ? '#cd834c' : '#e8ab64', 0, 0.14, -k * 0.377, 1.91, 0.142, 0.36);
  for (let s of [-1, 1])
    for (let j = 0; j < 4; j++) cyl(g, wood, s * 0.92, 0.049, -1.58 * j, 0.092, 0.118, 1.89, 9);
}
function pier() {
  const [x, z] = point(24, 2.38, -4.401);
  const g = group(world, x, 0.18, z);
  g.rotation.y = route[24].a;
  dock(g);
  light(g, -0.81, 0.22, -0.31, 0.76);
  bake(g);
  const b = group(g, -2.128, -0.07, -0.64);
  boat(b);
  bake(b);
  motions.push((t) => {
    b.rotation.y = 0.63 + 0.21 * sin(t * 0.52);
    b.rotation.z = 0.085 * sin(t * 1.28);
    b.position.y = -0.057 + 0.043 * cos(t * 1.19);
  });
}
export function sites() {
  const buildings = [];
  for (const { id, x, z, a, y, size, radius } of venues) {
    const g = mark(group(world, x, y - 0.046, z), 'tile' + id);
    const outside = Math.hypot(x, z) > Math.hypot(route[id].x, route[id].z);
    g.rotation.y = a + (outside ? pi : 0);
    g.scale.setScalar(size);
    buildings.push({ root: g, focus: vec(x, y + 1.34 * size, z), radius });
    if (id === 0) gate(g);
    if (id === 2 || id === 16) tent(g, id === 2 ? '#ffa425' : '#ef6043');
    if ([5, 21, 25, 26, 3, 19].includes(id)) cottage(g, id);
    if ([7, 10, 15, 30, 33].includes(id)) hall(g, id);
    if (id === 9 || id === 27) station(g, id);
    if (id === 34) lookout(g, '#493e8b');
    if (id === 31) {
      fossil(g);
      g.rotation.y += 0.422;
    }
    if (id === 30) {
      cube(g, wood, 0.922, 2.849, 0.259, 0.752, 0.673, 0.718, 0.046);
      cube(g, honey, 0.922, 2.942, 0.616, 0.598, 0.256, 0.049);
      cyl(g, pine, 0.922, 3.355, 0.261, 0.1, 0.744, 0.441, 4).rotation.y = pi * 0.25;
    }
    if (id === 22) {
      for (let j = 0; j < 13; j++)
        stone(g, '#875043', 1.282 * sin(j * 0.483), 0.154, 0.995 * cos(j * 0.483), 0.438, 0.371, 0.412);
      ball(g, glass, 0, 0.265, 0, 1.388, 0.104, 0.979);
      for (let k = 0; k < 4; k++)
        pipe(
          g,
          '#faffed',
          [
            [0.264 * k - 0.4, 0.345, 0],
            [0.264 * k - 0.33, 0.77, 0],
            [0.264 * k - 0.45, 1.077, 0],
            [0.264 * k - 0.39, 1.344, 0],
          ],
          0.029,
        );
    }
    if (id === 23)
      for (let j = 0; j < 10; j++) {
        let h = rand(0.872, 2.91);
        cyl(
          g,
          j % 2 ? '#483e4b' : '#74606d',
          1.214 * sin(j * 2.92),
          h * 0.48,
          1.139 * cos(j * 2.92),
          0.405,
          0.39,
          h,
          6,
        );
      }
    if ([0, 5, 7, 10, 15, 19, 21, 25, 26, 27, 30, 33, 34].includes(id))
      cyl(g, wood, 0, -0.169, 0, 1.872, 1.93, 0.442, 12);
    for (const s of [-1, 1]) {
      stone(g, id > 10 && id < 24 ? '#af744c' : '#b6a064', s * 1.522, 0.204, 0.006, 0.48, 0.354, 0.42);
      flowers(g, 1.285 * s, 0.082, 1.382, s === 1 ? '#ffd436' : '#fa6743');
      fronds(g, 1.263 * s, 0.08, 0.72, 0.673);
    }
    ao(g, 0, 0.079, 0, 4.86, 4.729, 0.613);
    bake(g);
  }
  pier();
  ropeway();
  bake(fixed);
  return buildings;
}
