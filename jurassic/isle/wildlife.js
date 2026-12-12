import {
  T,
  world,
  group,
  ball,
  cyl,
  rod,
  pipe,
  ring,
  mesh,
  vec,
  sin,
  cos,
  clamp,
  smooth,
  bake,
  ao,
  mark,
} from './kit.js';
import { route, point, habitats } from './route.js';
import { ground } from './terrain.js';
import { dinosaur } from '../sculpt.js';
import { sauropod } from './friends.js';
const ivory = '#fff3c9';
function eyes(g, x, y, z, r) {
  for (let s of [-1, 1]) {
    ball(g, '#37293c', x, y, z * s, r, r * 1.146, r, 14);
    ball(
      g,
      '#fffaf1',
      x + r * 0.55,
      y + r * 0.477,
      z * s + r * 0.632 * s,
      r * 0.365,
      r * 0.365,
      r * 0.365,
      8,
    );
  }
}
function plates(g, id) {
  const turtle = id === 28,
    col = turtle ? '#cd8142' : '#67b454',
    accent = turtle ? '#703e47' : '#e96526',
    b = group(g, 0, 0.93, 0),
    h = group(b, 1.231, 0.068, 0);
  ball(b, col, 0, 0, 0, 1.362, 0.722, 0.69, 21);
  ball(b, '#ffdd8d', 0.064, -0.242, 0.033, 1.124, 0.563, 0.617, 17);
  for (let side of [-1, 1])
    for (let k of [-1, 1]) {
      cyl(g, col, 0.693 * k, 0.48, 0.391 * side, 0.274, 0.195, 0.802, 12);
      ball(g, col, 0.696 * k, 0.19, 0.417 * side, 0.25, 0.194, 0.24, 12);
      for (let i = -1; i <= 1; i++)
        ball(g, ivory, 0.881 * k, 0.113, 0.391 * side + 0.117 * i, 0.076, 0.085, 0.076, 8);
    }
  const tail = group(b, -1.059, 0, 0);
  pipe(
    tail,
    col,
    [
      [0, 0, 0],
      [-0.7, -0.144, 0.151],
      [-1.283, -0.315, 0.067],
      [-1.752, -0.18, 0.076],
    ],
    [0.424, 0.236, 0.111, 0.04],
  );
  if (turtle) {
    ball(tail, accent, -1.66, -0.19, 0.03, 0.28, 0.239, 0.395);
    for (let i = -2; i <= 2; i++)
      for (let j = -1; j <= 1; j++)
        ball(b, accent, i * 0.423, 0.699 - 0.135 * j * j - 0.086 * i * i, 0.381 * j, 0.26, 0.179, 0.226, 10);
  } else {
    for (let i = -5; i <= 4; i++) {
      let r = 1.0 - i * i * 0.03;
      let m = stonePlate(
        b,
        i % 2 ? '#f39626' : accent,
        0.327 * i,
        0.731 - 0.042 * i * i + 0.13 * r,
        0.126 * (i % 2),
        r,
      );
      m.rotation.z = -i * 0.18;
    }
    for (let s of [-1, 1]) {
      rod(tail, ivory, [-1.48, -0.167, 0.1], [-1.68, 0.13, 0.69 * s], 0.094, 0.009);
      rod(tail, ivory, [-1.169, -0.14, 0], [-1.46, 0.26, 0.43 * s], 0.087, 0.01);
    }
  }
  ball(h, col, 0.121, 0.161, 0.02, 0.532, 0.418, 0.413, 21);
  ball(h, ivory, 0.388, -0.02, 0, 0.376, 0.214, 0.339);
  eyes(h, 0.317, 0.261, 0.334, 0.1);
  for (let s of [-1, 1]) ball(h, '#394834', 0.666, 0.095, 0.134 * s, 0.055);
  bake(h);
  bake(tail);
  bake(b, true, new Set([h, tail]));
  bake(g, true, new Set([b]));
  ao(g, 0, 0.061, 0, 4.84, 2.36);
  return (t, r) => {
    h.rotation.z = 0.095 * sin(1.27 * t) - 0.235 * r;
    h.rotation.y = r * 0.32 + 0.12 * cos(t);
    b.scale.y = 1 + 0.027 * sin(t * 2);
    tail.rotation.y = 0.38 * sin(1.85 * t) + 0.64 * r;
  };
}
function stonePlate(g, c, x, y, z, s) {
  const m = mesh(g, new T.IcosahedronGeometry(1, 0), c, x, y, z, 0.353 * s, 0.684 * s, 0.136 * s);
  return m;
}
function surf(g, long) {
  const p = group(g),
    c = long ? '#36aeb7' : '#426eb6',
    flipper = '#23588f';
  ball(p, c, 0, 0.016, 0, 1.572, 0.633, 0.59, 19);
  ball(p, ivory, 0.291, -0.194, 0, 1.377, 0.465, 0.52, 17);
  const tail = group(p, -1.01, 0, 0);
  pipe(
    tail,
    c,
    [
      [0, 0, 0],
      [-0.751, -0.019, 0],
      [-1.276, 0.223, 0.142],
      [-1.434, 0.65, 0.04],
    ],
    [0.434, 0.29, 0.166, 0.046],
  );
  if (!long) {
    stonePlate(p, flipper, -0.28, 0.69, 0, 0.961).rotation.z = 0.41;
    ball(tail, c, -1.43, 0.49, 0.04, 0.18, 0.664, 0.099).rotation.z = 0.325;
  }
  const h = group(p, long ? 1.56 : 1.224, long ? 1.798 : 0.151, 0);
  if (long)
    pipe(
      p,
      c,
      [
        [0.62, 0.1, 0],
        [1, 0.401, 0],
        [1.162, 1.192, 0],
        [1.321, 1.701, 0],
        [1.65, 1.797, 0],
      ],
      [0.5, 0.426, 0.29, 0.209, 0.296],
      20,
      13,
    );
  ball(h, c, 0, 0.061, 0, 0.535, 0.402, 0.414, 18);
  ball(h, c, 0.347, 0.015, 0, long ? 0.413 : 0.922, 0.216, 0.306, 15);
  ball(h, ivory, 0.33, -0.095, 0.003, long ? 0.446 : 0.97, 0.17, 0.29);
  eyes(h, 0.122, 0.166, 0.371, 0.11);
  for (let s of [-1, 1])
    ball(p, flipper, 0.155, -0.068, s * 0.886, 0.397, 0.132, 0.79, 14).rotation.y = -s * 0.583;
  for (let i = 0; i < 7; i++)
    ball(p, '#89dacc', -0.916 + 0.308 * i, 0.321 + 0.06 * sin(3 * i), 0.438, 0.099, 0.102, 0.104, 9);
  bake(h);
  bake(tail);
  bake(p, true, new Set([h, tail]));
  const ripples = [];
  for (let i = 0; i < 3; i++) {
    const a = ring(g, '#cffaff', 0, 0.049, 0, 1.73, 0.014, 46);
    a.scale.set(1.22, 0.74, 1);
    ripples.push(a);
  }
  return (t, r) => {
    p.position.y = 0.038 + 0.18 * sin(t * 1.54) + r * 0.64;
    p.position.x = 0.322 * sin(t * 0.72);
    p.rotation.z = 0.065 * sin(t * 1.33) + r * 0.27;
    tail.rotation.y = 0.287 * sin(t * 3.64);
    h.rotation.y = sin(t * 0.73) * 0.256 - r * 0.46;
    ripples.forEach((o, i) => {
      let f = (t * 0.292 + i / 3) % 1;
      o.scale.set(1.042 + 0.29 * f, 0.55 + 0.33 * f, 1);
      o.position.y = 0.019 + 0.046 * sin(3.14 * f);
    });
  };
}
export function wildlife() {
  const animals = new Map();
  for (let id of Object.keys(habitats).map(Number)) {
    const a = route[id].a,
      sea = [24, 32].includes(id),
      [x, z] = point(
        id,
        id === 1 ? 0.768 : id === 28 ? 0.213 : id === 8 ? -0.025 : id === 24 ? 0.2 : 0,
        sea ? 3.536 : id === 1 ? 5.243 : id === 4 ? 3.526 : id === 12 ? 4.246 : id === 18 ? 3.072 : 2.92,
      );
    const g = mark(group(world, x, sea ? 0 : ground(x, z) - 0.019, z), 'animal' + id);
    g.rotation.y = a;
    let update,
      react,
      respond = -8;
    const now = () => performance.now() / 1000;
    if (id === 1) {
      const dip = sauropod(g);
      g.scale.setScalar(0.954);
      update = (t) => dip.draw(t);
      react = () => (dip.at = now());
    } else if ([4, 12, 18].includes(id)) {
      const kind = id === 4 ? 'horn' : id === 12 ? 'wing' : 'rex';
      const base = group(g, 0, id === 12 ? 0.26 : -0.6, 0);
      const scale = id === 18 ? 1.39 : id === 12 ? 1.26 : 1.24;
      const run = dinosaur(base, kind, 0, 0, id === 12 ? -0.635 : id === 18 ? -0.793 : -0.862, scale);
      if (id !== 12) ao(g, 0, 0.071, 0, 5.32, 2.536);
      update = (t) => {
        run(t);
        if (id === 12) {
          base.position.z = sin(t * 0.66) * 1.252;
          base.rotation.y = 0.364 * sin(t * 0.58);
        }
      };
      react = run.react;
    } else {
      g.rotation.y = a - (sea ? 0.57 : 0.896);
      if (id === 28) g.scale.setScalar(1.033);
      else if (id === 8) g.scale.setScalar(1.095);
      const draw = sea ? surf(g, id === 24) : plates(g, id);
      update = (t) => {
        let u = clamp((t - respond) / 2.7);
        draw(t, smooth(u / 0.33) * smooth((1 - u) / 0.36));
      };
      react = () => (respond = now());
    }
    const focus = vec(
      x,
      g.position.y +
        { 1: 2.84, 4: 1.416, 8: 1.256, 12: 3.084, 18: 1.912, 24: 1.161, 28: 1.103, 32: 0.674 }[id],
      z,
    );
    animals.set(id, { g, update, react, focus });
  }
  return animals;
}
