import { TILES, ZONES } from '../park.js';
export const TAU = Math.PI * 2,
  delta = TAU / 36;
const hills = [
  0.56, 0.6, 0.58, 0.6, 0.68, 0.76, 1, 1.25, 1.48, 1.84, 2.05, 2.27, 2.42, 2.15, 1.94, 1.68, 1.44, 1.35, 1.69,
  1.96, 2.2, 2.05, 1.73, 1.3, 0.83, 0.64, 0.59, 0.67, 0.65, 0.56, 0.59, 0.52, 0.49, 0.48, 0.55, 0.54,
];
export const wrap = (x, n = 36) => ((x % n) + n) % n;
export const diff = (to, from, n = 36) => wrap(to - from + n * 0.5, n) - n * 0.5;
export const ease = (v) => {
  v = Math.max(0, Math.min(1, v));
  return v * v * (3 - 2 * v);
};
const blend = (a, b, k) => a + (b - a) * k;
export const bearing = (id) => (id - 2.5) * delta;
export function elevation(id) {
  id = wrap(id);
  let i = Math.floor(id);
  return blend(hills[i], hills[wrap(i + 1)], ease(id - i));
}
export const angleOf = (x, z) => wrap(Math.atan2(x / 1.095, z / 0.925) / delta + 2.5);
export function radial(i, r = 19.2) {
  const a = bearing(i);
  return [Math.sin(a) * r * 1.095, Math.cos(a) * r * 0.925];
}
export const sectorNames = ZONES;
export const accents = ['#33b098', '#77af36', '#d78c41', '#ed613a', '#30a6c5', '#a085ce'];
export const route = TILES.map((t) => {
  const [x, z] = radial(t.id),
    angle = Math.atan2(x / 1.095 ** 2, z / 0.925 ** 2),
    [nx, nz] = radial(t.id + 1);
  return {
    ...t,
    x,
    z,
    a: angle,
    y: elevation(t.id),
    width: Math.hypot(x - nx, z - nz) * 0.908,
    zone: ZONES[t.group],
    tint: accents[t.group],
  };
});
// Local +x follows the route. Positive depth always points into the island.
export function point(id, side = 0, depth = 0) {
  const t = route[id],
    s = Math.sin(t.a),
    c = Math.cos(t.a);
  return [t.x + c * side - s * depth, t.z - s * side - c * depth];
}
export const habitats = {
  1: '梁龙',
  4: '三角龙',
  8: '剑龙',
  12: '翼龙',
  18: '霸王龙',
  24: '蛇颈龙',
  28: '甲龙',
  32: '鱼龙',
};
export const heroStops = [1, 8, 12, 18, 24, 32];
export function ringPath(origin, goal) {
  const count = diff(goal, origin),
    path = [];
  for (let i = 0; i < Math.abs(count); i++) path.push(wrap(origin + Math.sign(count) * (i + 1)));
  return path;
}
