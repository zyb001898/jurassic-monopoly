// A small kit of recessed openings. The reveals and panes are real depths
// so they read around a corner, and can be batched into the surrounding walls.
import { T, pi, group, cube, cyl, ball, mesh, rod, windowGlass } from './kit.js';

export const lagoonGlass = windowGlass('#73c9d0', 0.71),
  skylight = windowGlass('#a0e5df', 0.9),
  candle = windowGlass('#ffcf6d', 1.12);
const cream = '#ffe7b2',
  bronze = '#bf7a35',
  mahogany = '#693d2a';
let arch;
function opening(g, c, x, y, z, w, h, d) {
  if (!arch) {
    const s = new T.Shape();
    s.moveTo(-0.5, -0.5);
    s.lineTo(0.5, -0.5);
    s.lineTo(0.5, 0.132);
    s.bezierCurveTo(0.5, 0.334, 0.261, 0.5, 0, 0.5);
    s.bezierCurveTo(-0.261, 0.5, -0.5, 0.334, -0.5, 0.132);
    s.closePath();
    arch = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 5 });
  }
  return mesh(g, arch, c, x, y, z, w, h, d);
}
export function archway(
  p,
  x,
  y,
  z,
  w,
  h,
  { frame = mahogany, light = lagoonGlass, door = false, trim = cream, bars = 0 } = {},
) {
  const g = group(p, x, y, z);
  g.scale.set(w, h, w);
  opening(g, frame, 0, 0, -0.052, 1, 1, 0.137);
  opening(g, trim, 0, -0.023, 0.064, 0.866, 0.888, 0.047);
  opening(g, door ? '#8f4f2c' : light, 0, -0.035, 0.104, 0.761, 0.827, 0.037);
  cube(g, trim, 0, -0.475, 0.105, 1.09, 0.085, 0.192);
  if (door) {
    for (const s of [-1, 1]) {
      opening(g, light, s * 0.177, 0.079, 0.139, 0.291, 0.355, 0.032);
      cube(g, frame, s * 0.176, -0.269, 0.144, 0.285, 0.204, 0.038);
      cube(g, '#bc6b39', s * 0.176, -0.265, 0.166, 0.205, 0.139, 0.025);
      ball(g, '#f9c665', s * 0.064, -0.143, 0.197, 0.033, 0.027, 0.032, 7);
    }
    cube(g, frame, 0, -0.058, 0.137, 0.042, 0.766, 0.063);
  } else {
    cube(g, frame, 0, 0.083, 0.143, 0.812, 0.048, 0.049);
    cube(g, frame, 0, -0.029, 0.143, 0.043, 0.834, 0.054);
    for (let i = 0; i < bars; i++)
      cube(g, bronze, (i - (bars - 1) / 2) * 0.146, -0.168, 0.176, 0.045, 0.516, 0.061);
  }
  return g;
}

export function porthole(p, x, y, z, r, rim = bronze, glass = skylight) {
  const g = group(p, x, y, z);
  for (const [c, size, depth] of [
    [rim, 1, 0.005],
    [mahogany, 0.808, 0.028],
    [glass, 0.681, 0.042],
  ])
    cyl(g, c, 0, 0, depth * r, size * r, size * r, r * (0.259 + depth * 5), 14).rotation.x = pi / 2;
  cube(g, rim, 0, 0, 0.291 * r, r * 0.118, r * 1.51, r * 0.116);
  cube(g, rim, 0, 0, 0.291 * r, r * 1.51, r * 0.118, r * 0.116);
  return g;
}
export function balustrade(p, x, y, z, w, h, count, timber = mahogany, wood = cream) {
  const g = group(p, x, y, z);
  cube(g, timber, 0, 0, 0, w * 1.059, h * 0.197, h * 0.669);
  cube(g, wood, 0, h, 0, w * 1.04, h * 0.197, h * 0.207);
  for (let i = 0; i <= count; i++) {
    const u = (i / count - 0.5) * w;
    const edge = !i || i === count;
    cyl(
      g,
      edge ? timber : wood,
      u,
      0.536 * h,
      0,
      h * (edge ? 0.142 : 0.071),
      h * (edge ? 0.162 : 0.079),
      1.059 * h,
      7,
    );
    if (edge) ball(g, bronze, u, 1.154 * h, 0, h * 0.15, h * 0.151, h * 0.15, 7);
  }
  return g;
}
export function ridgeTiles(p, offset, height, depth, slope, span, paint, edge) {
  for (const s of [-1, 1]) {
    const q = group(p, offset * s, height, 0);
    q.rotation.z = -s * slope;
    cube(q, paint, 0, 0, 0, span, 0.093, depth, 0.023);
    for (let j = -3; j <= 3; j++)
      cyl(q, j % 2 ? edge : paint, 0, 0.046, (j * depth) / 7, 0.028, 0.031, span, 7).rotation.z = pi / 2;
    cube(q, edge, 0, -0.002, depth * 0.478, span, 0.119, 0.062, 0.014);
  }
  rod(
    p,
    edge,
    [0, height + offset * Math.tan(slope), -depth * 0.523],
    [0, height + offset * Math.tan(slope), depth * 0.523],
    0.049,
    0.049,
    9,
  );
}
