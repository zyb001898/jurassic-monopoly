import {
  world,
  group,
  cyl,
  cube,
  mesh,
  pipe,
  rod,
  ball,
  bake,
  sin,
  mix,
  clamp,
  pi,
  surface,
  glow,
  luminous,
  ao,
} from './kit.js';
import { edges } from './landscape.js';
import { places } from './route.js';
import { TRAILS } from '../expeditions.js';
import { fronds } from './flora.js';

const timber = '#784730',
  elm = '#b67545',
  brass = '#e9a33d',
  rope = '#e7c080',
  green = '#143e39';
const bulb = luminous('#ffefae', '#ffa224', 0.24);
const palms = ['#38885a', '#cd6935', '#723633', '#137993'];
// Both the two feet and the boards follow this profile. The platforms are level.
const byId = new Map(edges.map((e) => [e.a.id * 100 + e.b.id, e]));
function elevation(edge, s) {
  const { a, b, span, inside, suspended } = edge;
  if (!inside) {
    // At a bend the inside corners reach further down the gangway. Rise only in
    // the space between the tiles so the timber never crosses the painted enamel.
    const overhang = (p) =>
      (0.5 * p.width * Math.abs(edge.dx * Math.cos(p.a) - edge.dz * sin(p.a)) +
        1.06 * Math.abs(edge.dx * sin(p.a) + edge.dz * Math.cos(p.a))) /
      span;
    const low = a.y < b.y ? a : b;
    const run = clamp(span - overhang(low), 0.27, 2.35);
    const position = low === a ? s : span - s;
    return mix(low.y, Math.max(a.y, b.y), clamp((position - span + run) / Math.max(0.23, run - 0.744)));
  }
  const t = clamp((s - 0.984) / (span - 1.968));
  return mix(a.y, b.y, t) - (suspended ? 0.159 : 0) * sin(pi * t);
}
export function pathHeight(start, end, progress) {
  const e = byId.get(start * 100 + end) || byId.get(end * 100 + start);
  if (!e) return mix(places[start].y, places[end].y, progress);
  return elevation(e, e.span * (start === e.a.id ? progress : 1 - progress));
}

function pier(g, z, height, w, light) {
  for (const side of [-1, 1]) {
    const x = side * w;
    cyl(g, timber, x, height - 0.492, z, 0.073, 0.119, 2.19, 8);
    for (const k of [0, 1]) cyl(g, rope, x, height + 0.419 + 0.075 * k, z, 0.089, 0.092, 0.057, 8);
    cyl(g, brass, x, height + 0.607, z, 0.091, 0.079, 0.065, 8);
    if (light && side === 1) {
      cyl(g, bulb, x, height + 0.724, z, 0.101, 0.091, 0.192, 6);
      cyl(g, green, x, height + 0.862, z, 0.014, 0.147, 0.11, 6);
      glow(g, x, height + 0.703, z, 1.339, '#ffbc60', 0.941);
    }
  }
}
function path(edge) {
  const { a, b, dx, dz, span, inside, bank, suspended } = edge;
  const g = group(world, a.x, 0, a.z);
  g.rotation.y = Math.atan2(dx, dz);
  const height = (s) => elevation(edge, s) + (inside ? 0.711 : 0.66);
  const w = inside ? 0.731 : 0.756;
  const start = inside ? 0.916 : 0.713;
  const length = span - start * 2;
  const n = Math.ceil(length / (inside ? 0.281 : 0.263));
  const ds = length / n,
    railPoints = [];
  for (let j = 0; j <= n; j++) {
    const d = start + ds * j,
      y = height(d);
    railPoints.push([d, y]);
    if (j === n) break;
    const top = height(d + ds);
    const p = group(g, 0, (top + y) / 2, d + ds * 0.5);
    p.rotation.x = -Math.atan((top - y) / ds);
    const run = Math.hypot(top - y, ds);
    cube(
      p,
      inside ? (j % 2 ? '#bf834e' : '#d99852') : j % 2 ? '#dfa963' : '#efc882',
      0,
      -0.075,
      0,
      w * 2 + (inside ? 0.116 : 0.021),
      0.143,
      run * 0.943,
    );
    // Nail heads and the safety stripe on the outside of a bridge.
    if (inside) {
      for (const side of [-1, 1]) {
        cyl(p, timber, side * (w - 0.12), -0.004, 0, 0.032, 0.024, 0.018, 5);
        cube(p, palms[bank], side * w, -0.069, 0, 0.097, 0.15, run * 0.962);
      }
    }
  }
  for (const side of [-1, 1]) {
    const bottom = railPoints.map(([z, y]) => [side * (w - 0.14), y - 0.178, z]);
    pipe(g, timber, bottom, 0.119, Math.max(5, n), 6);
    if (suspended) {
      const line = railPoints.map(([z, y]) => [
        side * w,
        y + 0.469 - 0.114 * sin(((z - start) / length) * pi),
        z,
      ]);
      pipe(g, rope, line, 0.035, 12, 6);
      for (let i = 2; i < n - 1; i += 3) {
        const [x, y, z] = line[i];
        rod(g, rope, [x, y, z], [x, railPoints[i][1] - 0.164, z], 0.026, 0.026, 6);
      }
    }
  }
  if (suspended) {
    pier(g, start + 0.016, height(start), w, a.stop === 'fork' || a.stop === 'relic');
    pier(g, start + length - 0.016, height(start + length), w, false);
  } else {
    for (const side of [-1, 1])
      cyl(g, timber, side * 0.494, height(span / 2) - 0.775, span / 2, 0.122, 0.151, 1.26, 7);
  }
  if (inside) {
    // Arrow points in the permitted direction of travel.
    const s = span * 0.5;
    const y = height(s) + 0.029;
    for (const x of [-1, 1])
      rod(
        g,
        '#fff3bf',
        [x * 0.238, height(s - 0.188) + 0.029, s - 0.188],
        [0, y + 0.044, s + 0.011],
        0.039,
        0.047,
        6,
      );
  }
  bake(g);
}

// A small standalone vignette on the untravelled side of each fan of paths.
function prop(tile) {
  const { x, z, y, trail, stop, id } = tile;
  if (!['camp', 'relic', 'outlook', 'bond'].includes(stop)) return;
  const relatives = edges
    .filter((e) => e.a === tile || e.b === tile)
    .map((e) => (e.a === tile ? e.b : e.a));
  let angle,
    best = -1;
  for (let i = 0; i < 32; i++) {
    const a = tile.a + Math.PI + (2 * pi * i) / 32;
    const score =
      Math.min(
        ...relatives.map(
          (t) => 1 - ((t.x - x) * Math.sin(a) + (t.z - z) * Math.cos(a)) / Math.hypot(t.x - x, t.z - z),
        ),
      ) +
      (stop === 'camp' ? 1.55 : 0.46) * Math.cos(a - tile.a - pi);
    if (score > best) {
      best = score;
      angle = a;
    }
  }
  const g = group(world, x, y + 0.744, z);
  g.rotation.y = angle;
  const stand = group(g, 0, 0, 1.512);
  stand.rotation.y = tile.a - angle;
  cyl(stand, timber, 0, -0.086, 0, 0.578, 0.547, 0.168, 12);
  cyl(stand, elm, 0, -0.007, 0, 0.537, 0.566, 0.055, 12);
  for (const side of [-1, 1]) cyl(stand, timber, 0.277 * side, -0.688, 0, 0.094, 0.122, 1.321, 8);
  const color = TRAILS[trail].bright;
  if (stop === 'relic') {
    cube(stand, '#814126', 0, 0.236, 0, 0.764, 0.462, 0.577, 0.055);
    const lid = cyl(stand, elm, 0, 0.449, 0, 0.273, 0.273, 0.777, 12);
    lid.rotation.z = pi * 0.5;
    for (const s of [-1, 1]) {
      cube(stand, brass, s * 0.274, 0.316, 0, 0.076, 0.596, 0.62, 0.026);
      cyl(stand, brass, s * 0.274, 0.451, 0, 0.312, 0.312, 0.089, 12).rotation.z = pi * 0.5;
    }
    cube(stand, brass, 0, 0.402, 0.316, 0.178, 0.174, 0.058, 0.023);
    ball(stand, green, 0, 0.41, 0.343, 0.044, 0.055, 0.022, 8);
    glow(stand, 0, 0.899, 0, 1.87, color, 0.925);
  } else if (stop === 'camp') {
    cube(stand, timber, 0, 0.33, 0, 0.754, 0.119, 0.585, 0.018);
    for (const s of [-1, 1]) {
      cube(stand, elm, 0.25 * s, 0.188, 0, 0.094, 0.341, 0.42);
      cyl(stand, '#945029', 0.369 * s, 0.568, -0.193, 0.027, 0.035, 1.102, 7);
    }
    for (let i = -2; i <= 2; i++)
      cube(stand, i % 2 ? color : '#fff1c2', i * 0.2, 1.017, 0, 0.213, 0.11, 0.862, 0.035).rotation.x =
        0.254;
    for (let j = -1; j <= 1; j++)
      ball(stand, j % 2 ? '#fc6035' : '#8dc52d', j * 0.186, 0.481, 0.05, 0.127, 0.139, 0.129, 9);
  } else if (stop === 'bond') {
    for (let j = 0; j < 11; j++) {
      const a = (j * pi * 2) / 11;
      ball(stand, elm, 0.387 * Math.cos(a), 0.127, 0.354 * sin(a), 0.157, 0.118, 0.146, 7);
    }
    for (const k of [-1, 1]) {
      const egg = group(stand, k * 0.151, 0.305, -k * 0.068);
      egg.rotation.z = -k * 0.202;
      ball(egg, '#ffefc5', 0, 0, 0, 0.188, 0.268, 0.188, 14);
      for (const [px, py, pz, r] of [
        [-0.076, 0.046, 0.157, 0.059],
        [0.087, -0.043, 0.151, 0.039],
        [0.04, 0.163, 0.108, 0.031],
      ])
        ball(egg, palms[trail], px, py, pz, r, r * 0.75, r * 0.61, 7);
    }
    fronds(stand, 0.069, 0.059, -0.209, 0.594);
  } else {
    cyl(stand, green, 0, 0.738, 0, 0.051, 0.084, 1.444, 9);
    ball(stand, brass, 0, 1.485, 0, 0.101, 0.101, 0.101, 8);
    const flag = surface(
      [
        0, 1.378, 0, 0.441, 1.312, 0.064, 0.832, 1.372, -0.048, 0.554, 1.124, 0.016, 0.828, 0.944, -0.049,
        0.351, 0.976, 0.077, 0, 0.981, 0,
      ],
      [0, 5, 1, 0, 6, 5, 1, 5, 3, 1, 3, 2, 5, 4, 3, 0, 1, 5, 0, 5, 6, 1, 3, 5, 1, 2, 3, 5, 3, 4],
    );
    mesh(stand, flag, color);
  }
  ao(stand, 0, 0.032, 0, 1.118, 0.932, 0.52);
  bake(g);
}
export function paths() {
  edges.forEach(path);
  places.forEach(prop);
}
