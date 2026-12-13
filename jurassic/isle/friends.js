import { family, legs } from './milk.js';
import { costumed } from './stars.js';
import { performancePose } from './motion.js';
import {
  T,
  pi,
  group,
  ball,
  pipe,
  rod,
  cube,
  cyl,
  ring,
  ao,
  lathe,
  mesh,
  sin,
  cos,
  bake,
  abs,
} from './kit.js';
const cream = '#fff0ce',
  gold = '#ffc456',
  fur = '#e88a39';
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
function dogModel(p) {
  const main = group(p),
    head = group(main, 0, 1.265, 0.02),
    arms = [],
    feet = legs(p, { spread: 0.238, sole: cream, coat: fur, width: 1.01 }),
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
  return (pose) => {
    const { t, walk, step, bounce, act, blink } = pose;
    feet(pose, { lower: -bounce });
    main.position.y = 0.015 * sin(t * 2.76) + bounce;
    head.rotation.z = 0.074 * sin(t * 1.54) + 0.16 * act;
    head.rotation.x = -0.119 * pose.lookUp + 0.033 * sin(t * 2.55) - 0.13 * act;
    head.rotation.y = sin(t * 1.1) * 0.082;
    main.rotation.z = 0.038 * step;
    main.rotation.y = 0.063 * walk * sin(t * 9);
    guard.quaternion
      .copy(arms[1].quaternion)
      .invert()
      .multiply(guardOffset.setFromEuler(guardPose.set(-0.05, 0.18, -0.155 * act)));
    tongue.position.y = -0.244 + 0.013 * sin(t * 8);
    tail.rotation.y = 0.64 * sin(t * 8);
    eyes.forEach((e) => (e.scale.y = 1 - 0.96 * blink));
    arms.forEach((a, i) => {
      let s = i ? 1 : -1;
      a.rotation.x = -s * step * 0.237 - act * (i ? 0.617 : 0.471) + sin(t * 3) * 0.045;
      a.rotation.z = s * act * (i ? 0.41 : 0.63);
      a.rotation.y = i ? -act * 0.29 : 0;
    });
  };
}

export const signature = {
  frog: 'laugh',
  dog: 'guard',
  whale: 'bowl',
  penguin: 'chirp',
  naidan: 'rock',
  naigou: 'pounce',
  naichong: 'flutter',
  naishu: 'cheer',
  naicha: 'brew',
};

export function friend(id, seat, parent) {
  const g = group(parent);
  const shadow = ao(g, 0, 0.014, 0, id === 'naigou' ? 1.628 : 1.764, id === 'naigou' ? 2.04 : 1.287, 0.653);
  const body = group(g);
  const update =
    id === 'dog'
      ? dogModel(body)
      : id === 'whale' || id === 'penguin'
        ? costumed(body, id === 'whale')
        : family(id, body, seat);
  const box = new T.Box3().setFromObject(body);
  const height = box.max.y;
  function draw(params) {
    const pose = performancePose(params);
    const { t, act, walk } = pose;
    const hop = params.hop || 0,
      press = params.press || 0;
    const jump = id === 'naidan' || id === 'naicha';
    const bounce =
      id === 'naidan' ? 0.158 * act * abs(sin(t * 5)) : id === 'naigou' ? 0.213 * act * abs(sin(t * 6)) : 0;
    body.position.y = hop + bounce;
    body.rotation.x = jump ? 0.091 * pose.step - 0.024 * act : 0;
    body.rotation.y = (params.yaw || 0) + 0.038 * sin(t * 1.64);
    body.rotation.z = jump ? 0.068 * pose.step : 0;
    const stretch = jump ? 0.111 * hop - 0.123 * press : 0;
    body.scale.set(1 - stretch * 0.5, 1 + stretch, 1 - stretch * 0.5);
    shadow.material.opacity = 0.637 - 0.421 * (hop + bounce);
    shadow.rotation.z = body.rotation.y;
    update(pose);
  }
  draw({ time: 0 });
  return { g, body, shadow, draw, height };
}
