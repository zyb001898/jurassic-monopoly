import { mantle } from './saur.js';
import {
  T,
  sqrt,
  pi,
  world,
  group,
  ball,
  pipe,
  rod,
  cube,
  cyl,
  ring,
  ao,
  lathe,
  mark,
  mesh,
  sin,
  cos,
  bake,
  smooth,
  clamp,
  abs,
  max,
} from './kit.js';
const cocoa = '#462736',
  cream = '#fff0ce',
  gold = '#ffc456',
  leather = '#985335',
  fur = '#e88a39',
  lemon = '#ffc331';
const pupil = new T.MeshPhongMaterial({ color: 0x221825, specular: 0x554340, shininess: 60 });
const glint = new T.MeshBasicMaterial({ color: 0xfffdf1 });
function eye(p, x, y, z, r, hue = '#49624b') {
  const e = group(p, x, y, z);
  ball(e, hue, 0, 0, 0, r * 1.16, r * 1.24, r * 0.68, 20);
  ball(e, pupil, 0, 0, r * 0.36, r * 0.93, r * 1.04, r * 0.58, 20);
  ball(e, glint, -0.27 * r, 0.39 * r, 0.91 * r, 0.27 * r, 0.3 * r, 0.13 * r, 12).castShadow = false;
  ball(e, glint, 0.32 * r, -0.31 * r, 0.92 * r, 0.115 * r, 0.115 * r, 0.07 * r, 10).castShadow = false;
  return e;
}
function scarf(p, c, y, w, d) {
  const s = group(p, 0, y, 0);
  ring(s, c, 0, 0, 0, w, 0.076, 36).scale.y = d / w;
  const tip = group(s, 0.29, -0.03, d * 0.78);
  tip.rotation.z = -0.24;
  ball(tip, c, 0, 0, 0.015, 0.11, 0.105, 0.085);
  for (let j = 0; j < 2; j++)
    ball(tip, c, 0.115 + j * 0.074, -0.138 + j * 0.09, 0.025, 0.085, 0.19, 0.054).rotation.z =
      0.53 + j * 0.58;
  ball(tip, '#ffcf61', 0, 0.01, 0.093, 0.052, 0.052, 0.021);
}
function frogModel(p) {
  const core = group(p),
    face = group(core),
    arms = [],
    feet = [],
    eyes = [];
  const trunk = lathe(
    core,
    lemon,
    [
      [0, 0.24],
      [0.31, 0.26],
      [0.498, 0.41],
      [0.555, 0.65],
      [0.514, 0.91],
      [0.42, 1.19],
      [0.402, 1.51],
      [0.35, 1.673],
      [0.22, 1.78],
      [0.0, 1.826],
    ],
    0,
    0,
    0,
    44,
  );
  trunk.scale.z = 0.905;
  ball(core, '#ffdf80', 0, 0.671, 0.347, 0.396, 0.393, 0.16, 28);
  for (let s of [-1, 1]) {
    const leg = group(p, s * 0.214, 0.38, 0);
    feet.push(leg);
    ball(leg, lemon, 0, -0.144, 0, 0.132, 0.22, 0.15);
    ball(leg, '#774632', 0, -0.286, 0.066, 0.15, 0.08, 0.195);
    for (let i = -1; i <= 1; i++)
      ball(leg, '#654033', i * 0.086, -0.301, 0.221 - 0.03 * abs(i), 0.055, 0.059, 0.098, 12);
    const a = group(core, s * 0.406, 1.035, 0.042);
    arms.push(a);
    pipe(
      a,
      lemon,
      [
        [0, 0, 0],
        [s * 0.108, -0.182, 0.102],
        [s * 0.056, -0.334, 0.276],
        [-s * 0.054, -0.361, 0.383],
      ],
      [0.11, 0.125, 0.11, 0.08],
      18,
      13,
    );
    ball(a, lemon, 0, 0, 0, 0.115);
    ball(a, '#744632', -s * 0.084, -0.365, 0.399, 0.116, 0.101, 0.081);
    for (let j = -1; j <= 1; j++)
      ball(a, '#664032', -s * (0.162 - 0.018 * abs(j)), -0.366 + 0.054 * j, 0.427, 0.063, 0.043, 0.044, 10);
    const e = eye(face, s * 0.22, 1.467, 0.305, 0.077, '#3b7236');
    e.rotation.y = s * 0.39;
    eyes.push(e);
    ball(face, '#ff874f', s * 0.278, 1.326, 0.268, 0.077, 0.03, 0.018).rotation.y = s * 0.61;
  }
  const smile = group(face);
  pipe(
    smile,
    cocoa,
    [
      [-0.127, 1.345, 0.361],
      [0, 1.321, 0.377],
      [0.127, 1.345, 0.361],
    ],
    0.015,
    16,
  );
  const laugh = group(face);
  ball(laugh, cocoa, 0, 1.324, 0.362, 0.158, 0.115, 0.05);
  ball(laugh, '#f6786b', 0, 1.277, 0.41, 0.086, 0.043, 0.012);
  const hat = group(core, -0.015, 1.714, -0.017);
  hat.rotation.z = 0.095;
  hat.rotation.x = -0.17;
  lathe(hat, '#e8ad58', [
    [0, -0.017],
    [0.45, -0.028],
    [0.586, -0.001],
    [0.59, 0.034],
    [0.42, 0.063],
    [0.323, 0.062],
    [0.265, 0.277],
    [0, 0.317],
  ]);
  ring(hat, '#ffe299', 0, 0.012, 0, 0.577, 0.023, 48);
  cyl(hat, leather, 0, 0.108, 0, 0.307, 0.335, 0.09, 32);
  cube(hat, '#ffc347', -0.056, 0.111, 0.33, 0.125, 0.093, 0.028, 0.014);
  cube(hat, leather, -0.056, 0.111, 0.347, 0.08, 0.05, 0.01);
  for (let s of [-1, 1]) ball(hat, '#774b29', s * 0.147, 0.215, 0.239, 0.022);
  ball(hat, '#19896a', 0.3, 0.223, 0.01, 0.076, 0.207, 0.04).rotation.z = -0.52;
  rod(hat, '#c3d769', [0.19, 0.079, 0.05], [0.386, 0.39, 0.054], 0.01);
  scarf(core, '#ef5331', 1.143, 0.428, 0.407);
  cube(core, '#b86637', 0, 0.891, -0.408, 0.68, 0.67, 0.316, 0.105);
  cube(core, '#df9650', 0, 1.019, -0.501, 0.703, 0.321, 0.233, 0.09);
  bake(hat);
  bake(core, true, new Set([...arms, ...eyes, smile, laugh, hat]));
  for (const arm of arms) bake(arm);
  return ({ t, walk, bounce, act, blink }) => {
    const vib = sin(t * 22) * act;
    core.rotation.x = 0.025 * sin(t * 2.22) + act * 0.12 + vib * 0.062;
    core.rotation.z = sin(t * 2.6) * 0.025 + sin(t * 13) * walk * 0.08;
    core.position.y = 0.015 * sin(t * 2.6) + 0.024 * vib;
    hat.rotation.x = -0.17 + sin(t * 3) * 0.022;
    eyes.forEach((e) => {
      e.scale.y = (1 - blink * 0.96) * (1 - 0.9 * act);
    });
    smile.visible = act < 0.25;
    laugh.visible = act >= 0.25;
    arms.forEach((a, i) => {
      let s = i ? 1 : -1;
      a.rotation.x = 0.07 * sin(t * 2.6) + s * walk * 0.64 * sin(t * 12) - act * 0.36 + vib * 0.09;
      a.rotation.y = -s * act * 0.28;
      feet[i].rotation.x = -s * walk * 0.9 * sin(t * 12) - bounce * 0.24;
    });
  };
}
function dogModel(p) {
  const main = group(p),
    head = group(main, 0, 1.265, 0.02),
    arms = [],
    feet = [],
    eyes = [];
  ball(main, fur, 0, 0.696, -0.02, 0.477, 0.557, 0.393, 32);
  ball(main, cream, 0, 0.655, 0.165, 0.393, 0.477, 0.274, 28);
  ball(head, fur, 0, 0.01, 0, 0.571, 0.494, 0.49, 36);
  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.355, 0.339, -0.038);
    ear.rotation.z = -s * 0.274;
    const shell = lathe(
      ear,
      fur,
      [
        [0.177, -0.053],
        [0.206, 0.045],
        [0.139, 0.226],
        [0.055, 0.38],
        [0, 0.409],
      ],
      0,
      0,
      0,
      22,
    );
    shell.scale.z = 0.628;
    const inside = lathe(
      ear,
      '#9e5140',
      [
        [0, 0.013],
        [0.139, 0.041],
        [0.067, 0.227],
        [0, 0.322],
      ],
      0,
      0,
      0.091,
      20,
    );
    inside.scale.z = 0.425;
    inside.rotation.x = -0.119;
    ball(head, cream, s * 0.235, -0.151, 0.271, 0.301, 0.208, 0.189, 24);
    ball(head, cream, s * 0.244, 0.204, 0.397, 0.086, 0.044, 0.028).rotation.z = -s * 0.232;
    const e = eye(head, s * 0.228, 0.052, 0.445, 0.07, '#542d20');
    e.rotation.y = s * 0.38;
    eyes.push(e);
    ball(head, '#f59168', s * 0.348, -0.059, 0.416, 0.068, 0.033, 0.016).rotation.y = 0.47 * s;
    const leg = group(p, 0.24 * s, 0.35, 0);
    feet.push(leg);
    ball(leg, fur, 0, -0.132, 0, 0.147, 0.222, 0.152);
    ball(leg, cream, 0, -0.248, 0.061, 0.158, 0.107, 0.19);
    for (let i = -1; i <= 1; i++)
      ball(leg, cream, i * 0.084, -0.278, 0.18 - 0.024 * abs(i), 0.068, 0.065, 0.083, 10);
    const a = group(main, s * 0.399, 0.85, 0);
    arms.push(a);
    ball(a, fur, s * 0.083, -0.089, 0.163, 0.149, 0.153, 0.254).rotation.y = s * 0.47;
    ball(a, cream, s * 0.161, -0.098, 0.33, 0.139, 0.128, 0.133);
  }
  ball(head, '#512a2a', 0, -0.175, 0.457, 0.141, 0.12, 0.093);
  const tongue = ball(head, '#ff7773', 0, -0.244, 0.54, 0.074, 0.091, 0.034);
  for (let s of [-1, 1]) ball(head, '#fff2cd', s * 0.108, -0.088, 0.46, 0.161, 0.126, 0.104, 24);
  ball(head, pupil, 0, -0.016, 0.551, 0.106, 0.074, 0.058, 20);
  ball(head, glint, -0.026, 0.015, 0.601, 0.034, 0.012, 0.006);
  scarf(main, '#058983', 0.924, 0.468, 0.414);
  const tail = group(main, 0, 0.481, -0.285);
  pipe(
    tail,
    fur,
    [
      [0, 0, 0],
      [0.049, 0.204, -0.3],
      [0.34, 0.443, -0.323],
      [0.504, 0.333, -0.194],
      [0.37, 0.211, -0.16],
    ],
    [0.104, 0.142, 0.155, 0.132, 0.079],
  );
  ball(tail, cream, 0.385, 0.221, -0.16, 0.115);
  const blade = group(arms[0], -0.19, -0.108, 0.377);
  blade.rotation.z = 0.45;
  cyl(blade, '#794333', 0, 0, 0, 0.054, 0.054, 0.44);
  ball(blade, gold, 0, -0.227, 0, 0.078);
  cube(blade, gold, 0, 0.186, 0, 0.438, 0.089, 0.126, 0.042);
  const tip = new T.Shape();
  tip.moveTo(-0.112, 0.2);
  tip.lineTo(-0.112, 0.794);
  tip.lineTo(0, 0.969);
  tip.lineTo(0.112, 0.794);
  tip.lineTo(0.112, 0.2);
  tip.closePath();
  mesh(
    blade,
    new T.ExtrudeGeometry(tip, { depth: 0.053, bevelThickness: 0.018, bevelSize: 0.016, bevelSegments: 3 }),
    '#c3e4f3',
    0,
    0,
    -0.018,
  );
  rod(blade, '#f9ffff', [0, 0.213, 0.054], [0, 0.936, 0.054], 0.016, 0.004);
  ball(blade, '#11a9a2', 0, 0.183, 0.074, 0.052);
  const guard = group(arms[1], 0.18, -0.092, 0.426);
  guard.rotation.y = 0.18;
  for (let i = 0; i < 3; i++) {
    const sh = new T.Shape();
    sh.moveTo(-0.34, 0.264);
    sh.quadraticCurveTo(0, 0.478, 0.34, 0.264);
    sh.bezierCurveTo(0.34, -0.18, 0.19, -0.334, 0, -0.434);
    sh.bezierCurveTo(-0.19, -0.334, -0.34, -0.18, -0.34, 0.264);
    const a = mesh(
      guard,
      new T.ExtrudeGeometry(sh, {
        depth: 0.042,
        bevelThickness: 0.018,
        bevelSize: 0.014,
        bevelSegments: 2,
        curveSegments: 8,
      }),
      ['#874122', '#ffbc4f', '#168680'][i],
      0,
      0,
      0.036 * i,
    );
    a.scale.setScalar([1, 0.965, 0.794][i]);
  }
  ball(guard, gold, 0, -0.053, 0.15, 0.111, 0.084, 0.034);
  for (let i = -1; i <= 1; i++)
    ball(guard, gold, i * 0.115, 0.112 - abs(i) * 0.046, 0.151, 0.044, 0.062, 0.028);
  const guardOffset = new T.Quaternion(),
    guardPose = new T.Euler();
  bake(guard);
  for (const a of arms) bake(a, true, new Set([guard]));
  bake(head, true, new Set([...eyes, tongue]));
  bake(main, true, new Set([head, ...arms, tail]));
  return ({ t, walk, bounce, act, blink }) => {
    main.position.y = 0.015 * sin(t * 2.76) + bounce * 0.08;
    head.rotation.z = 0.074 * sin(t * 1.54) + 0.16 * act;
    head.rotation.x = 0.033 * sin(t * 2.55) - 0.13 * act;
    head.rotation.y = sin(t * 1.1) * 0.082;
    guard.quaternion
      .copy(arms[1].quaternion)
      .invert()
      .multiply(guardOffset.setFromEuler(guardPose.set(-0.05, 0.18, -0.155 * act)));
    tongue.position.y = -0.244 + 0.013 * sin(t * 8);
    tail.rotation.y = 0.64 * sin(t * 8);
    eyes.forEach((e) => (e.scale.y = 1 - 0.96 * blink));
    arms.forEach((a, i) => {
      let s = i ? 1 : -1;
      a.rotation.x = s * walk * 0.46 * sin(t * 14) - act * (i ? 0.495 : 0.235) + sin(t * 3) * 0.045;
      a.rotation.z = s * act * (i ? 0.41 : 0.63);
      a.rotation.y = i ? -act * 0.29 : 0;
      feet[i].rotation.x = -s * walk * 0.93 * sin(t * 14) - bounce * 0.25;
    });
  };
}
export function friend(id, seat) {
  const g = group(),
    stand = group(g),
    body = group(g),
    color = seat || (id ? '#0d9892' : '#d3602b');
  mark(g, id ? 'dog' : 'frog');
  cyl(stand, '#713f2d', 0, 0.068, 0, 0.691, 0.671, 0.118, 48);
  cyl(stand, color, 0, 0.145, 0, 0.647, 0.691, 0.083, 48);
  ring(stand, gold, 0, 0.105, 0, 0.674, 0.024, 48);
  ring(stand, '#fff2ae', 0, 0.182, 0, 0.571, 0.018, 48);
  ao(stand, 0, 0.196, 0, 1.28, 0.979, 0.66);
  ao(stand, 0, 0.012, 0, 1.993, 1.877, 0.49);
  const update = id ? dogModel(body) : frogModel(body);
  body.scale.setScalar(1.013);
  body.position.y = 0.174;
  const anim = {
    g,
    body,
    stand,
    id,
    at: id ? 3 : 2,
    action: -10,
    hop: 0,
    walking: false,
    face: id ? -0.29 : 0.26,
  };
  anim.draw = (t, still = false) => {
    const u = clamp((t - anim.action) / 1.58),
      act = smooth(u / 0.2) * smooth((1 - u) / 0.23);
    if (still && !anim.walking && act === 0) t = 1.18;
    const phase = (t + id * 1.1) % 3.65,
      blink = max(0, 1 - abs(phase - 0.17) / 0.09);
    body.position.y = 0.18 + act * (id ? 0.12 * abs(sin(u * 8)) : 0.03);
    body.rotation.y = anim.face + sin(t * 1.4 + id * 1.7) * 0.05 + act * 0.16 * sin(t * 8);
    body.scale.y = 1.013 + anim.hop * 0.07 - (1 - anim.hop) * (anim.walking ? 0.072 : 0);
    update({ t: t + id, bounce: anim.hop, walk: anim.walking ? 1 : 0, act, blink });
  };
  return anim;
}

export function sauropod(parent = world) {
  const g = mark(group(parent, 0, 0, 0), 'dino');
  const jade = '#30b3a3',
    under = '#fff1be',
    accent = '#ffae42';
  ao(g, 0, 0.028, 0, 5.6, 2.59, 0.52);
  const torso = group(g, 0, 1.38, 0),
    neck = group(torso, -0.964, 0.11, 0.134),
    skull = group(neck, -1.13, 2.64, 0.868),
    tail = group(torso, 1.09, 0.11, 0);
  const eyes = [];
  const deform = mantle(torso, neck, tail);
  for (let j = 0; j < 9; j++) {
    const a = -0.968 + j * 0.329;
    const b = [0.823, 0.92, 0.966, 1.007, 1.024, 1.011, 0.924, 0.809, 0.664][j];
    ball(
      torso,
      j % 2 ? accent : '#ffc451',
      a,
      b,
      0.009,
      0.178,
      0.214 + 0.094 * sin((pi * j) / 8),
      0.139,
      16,
    ).rotation.z = -a * 0.384;
  }
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      const leg = group(g, s * 0.988 + 0.134 * k, 0, k * 0.464),
        c = k === 1 ? jade : '#259388';
      ball(leg, c, 0, 1.06, 0, 0.476, 0.677, 0.431, 24);
      cyl(leg, c, 0.038 * s, 0.629, 0, 0.382, 0.317, 0.868, 24);
      ball(leg, c, 0.028 * s, 0.209, 0.035, 0.394, 0.253, 0.383, 24);
      for (let a = -1; a <= 1; a++)
        ball(leg, under, 0.185 * a, 0.126, 0.331 - 0.04 * abs(a), 0.105, 0.115, 0.107);
      ao(leg, 0, 0.029, 0, 1.476, 1.376, 0.56);
    }
  for (let i = 0; i < 7; i++) {
    const r = 0.127 - i * 0.006;
    ball(
      neck,
      i % 2 ? accent : '#ffcc5b',
      -1.107 - 0.062 * i,
      0.714 + i * 0.287,
      0.097 + 0.094 * i,
      r,
      r * 0.97,
      r * 0.91,
    );
  }
  for (let i = 0; i < 6; i++)
    ball(
      tail,
      i % 2 ? accent : '#ffcc5b',
      0.822 + i * 0.388,
      0.339 - 0.177 * i + 0.016 * i * i,
      0.07 + 0.02 * i * i,
      0.129 - i * 0.011,
      0.155 - i * 0.018,
      0.096,
    );
  ball(skull, jade, 0, 0.066, 0.043, 0.749, 0.655, 0.714, 36);
  ball(skull, under, 0, -0.232, 0.493, 0.68, 0.338, 0.609, 32);
  ball(skull, '#4cc3a6', 0, 0.0, 0.532, 0.73, 0.363, 0.638, 36);
  pipe(
    skull,
    '#225959',
    Array.from({ length: 19 }, (_, i) => {
      const x = (i - 9) * 0.052,
        y = -0.251 + 0.431 * x * x;
      return [
        x,
        y,
        0.014 +
          max(
            0.532 + 0.638 * sqrt(max(0, 1 - (x / 0.73) ** 2 - (y / 0.363) ** 2)),
            0.493 + 0.609 * sqrt(max(0, 1 - (x / 0.68) ** 2 - ((y + 0.232) / 0.338) ** 2)),
          ),
      ];
    }),
    0.019,
  );
  for (let s of [-1, 1]) {
    ball(skull, '#227e72', s * 0.247, 0.167, 1.047, 0.059, 0.038, 0.052);
    ball(skull, '#ffd075', s * 0.637, -0.071, 0.753, 0.095, 0.059, 0.048).rotation.y = s * 0.83;
    const e = eye(skull, s * 0.485, 0.296, 0.509, 0.143, '#116856');
    e.rotation.y = 0.555 * s;
    eyes.push(e);
    ball(skull, '#76d695', s * 0.435, 0.496, 0.425, 0.154, 0.067, 0.103).rotation.z = -s * 0.21;
  }
  for (let j = 0; j < 3; j++)
    ball(skull, accent, 0, 0.671 - 0.123 * j, 0.056 - 0.261 * j, 0.113, 0.184 - j * 0.025, 0.138).rotation.x =
      -0.43;
  bake(torso, true, new Set([neck, tail]));
  bake(tail);
  bake(neck, true, new Set([skull]));
  bake(skull, true, new Set(eyes));
  bake(g, true, new Set([torso]));
  const react = {
    at: -8,
    draw(t) {
      let u = clamp((t - this.at) / 3.1),
        nod = smooth(u / 0.39) * smooth((1 - u) / 0.39),
        blink = max(0, 1 - abs(((t + 1) % 4.08) - 0.22) / 0.124);
      torso.position.y = 1.38 + 0.032 * sin(t * 1.84);
      tail.rotation.y = 0.184 * sin(t * 1.279);
      tail.rotation.z = 0.077 * cos(t * 1.705);
      neck.rotation.x = 0.025 * sin(t * 1.5) + 0.502 * nod;
      neck.rotation.z = 0.055 * sin(t * 0.878) + 0.156 * nod;
      deform();
      skull.rotation.y = 0.493 + 0.16 * sin(0.85 * t);
      skull.rotation.z = -0.096 + 0.05 * sin(t * 1.24) - 0.177 * nod;
      skull.rotation.x = 0.113 + 0.054 * cos(t * 1.8) - 0.284 * nod + 0.078 * nod * sin(9 * t);
      eyes.forEach((e) => (e.scale.y = 1 - 0.93 * blink));
    },
  };
  return react;
}
