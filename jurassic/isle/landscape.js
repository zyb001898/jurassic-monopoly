import { angleOf, diff, elevation, radius, places, route, ease } from './route.js';
import { HABITATS } from '../species.js';

const { min, max, sin, cos, sqrt, abs, exp } = Math;
const mix = (a, b, u) => a + (b - a) * u;
const bump = (t) => exp(-t * t);

// x, z, level of enclosure, size, turn relative to the coast, extra space for the pack.
const enclosures = {
  1: [-4.88, 11.68, 0.92, 0.94, -0.44],
  4: [4.41, 16.21, 1.04, 0.834, -0.69],
  6: [16.97, 21.53, 0.557, 0.93, -0.49],
  8: [22.63, 13.48, 1.07, 0.928, -0.147],
  12: [19.231, -1.735, 5.94, 0.819, -1.24],
  13: [19.414, -4.18, 2.82, 0.661, -0.649, 2.423],
  14: [24.786, -10.67, 1.51, 0.88, -0.51],
  17: [11.066, -13.462, 1.941, 0.768, -1.217],
  18: [8.435, -16.037, 2.09, 0.858, -0.89],
  20: [1.221, -17.061, 2.42, 0.773, -0.592],
  24: [-16.104, -20.102, 0.178, 1.205, -0.578],
  28: [-21.638, -5.142, 1.078, 0.933, -0.94],
  32: [-25.299, 10.41, 0.103, 1.145, -0.732],
  35: [-15.335, 20.617, 0.226, 1.181, -0.37],
};
export const homes = Object.entries(enclosures).map(([key, [x, z, y, size, turn, span]]) => {
  const id = +key,
    species = HABITATS.get(id);
  return {
    x,
    z,
    y,
    size,
    turn,
    id,
    species,
    a: route[id].a + turn,
    sea: species.group === '海生',
    air: species.group === '飞行',
    radius: span || size * 1.85,
  };
});

// Public buildings and small landmarks have a flat foundation radius.
// Positions deliberately leave the four entrances and all their bridge ends open.
export const venues = [
  [0, -8.27, 13.64, 0.82, 1.66, 0.86],
  [2, -2.91, 16.236, 0.768, 1.23, 0.81],
  [3, 1.847, 17.741, 0.753, 1.176, 0.677],
  [5, 12.094, 16.806, 1.072, 1.543, 0.853],
  [7, 14.991, 13.25, 1.494, 1.53, 0.774],
  [9, 16.812, 8.899, 1.841, 1.43, 0.753],
  [10, 24.617, 5.772, 1.624, 1.76, 0.693],
  [15, 16.416, -8.43, 2.392, 1.482, 0.719],
  [16, 19.467, -16.837, 1.121, 1.229, 0.824],
  [19, 7.738, -23.348, 1.346, 1.502, 0.762],
  [21, -2.036, -16.66, 2.251, 1.45, 0.819],
  [22, -5.633, -15.428, 1.936, 1.362, 0.877],
  [23, -10.919, -10.637, 1.415, 0.99, 0.624],
  [25, -14.542, -11.952, 1.024, 1.707, 0.866],
  [26, -17.79, -9.783, 1.138, 1.51, 0.79],
  [27, -20.419, -8.167, 1.296, 1.36, 0.738],
  [30, -20.062, 1.93, 0.943, 1.44, 0.766],
  [31, -18.697, 4.957, 0.812, 0.96, 0.844],
  [33, -16.648, 8.337, 0.768, 1.571, 0.757],
  [34, -9.669, 10.676, 0.943, 0.982, 0.889],
].map(([id, x, z, y, radius, size]) => ({ id, x, z, y, radius, size, a: route[id].a }));

export const foundations = [...homes.filter((p) => !p.sea && !p.air), ...venues];
export const edges = places.flatMap((a) =>
  a.next.map((id) => {
    const b = places[id],
      dx = b.x - a.x,
      dz = b.z - a.z;
    const span = Math.hypot(dx, dz),
      bank = a.trail ?? b.trail,
      inside = bank !== undefined;
    const suspended =
      inside && (bank === 3 || [a.stop, b.stop].some((kind) => ['hazard', 'relic'].includes(kind)));
    return { a, b, dx, dz, span, bank, inside, suspended };
  }),
);
const inland = edges.filter((e) => e.inside);
export function nearestPath(x, z, paths = edges) {
  let distance = 1e4,
    height = 0,
    record;
  for (const e of paths) {
    const dx = x - e.a.x,
      dz = z - e.a.z;
    const t = min(1, max(0, (dx * e.dx + dz * e.dz) / (e.span * e.span)));
    const x2 = dx - e.dx * t,
      z2 = dz - e.dz * t;
    const d = x2 * x2 + z2 * z2;
    if (d < distance) {
      distance = d;
      height = mix(e.a.y, e.b.y, t);
      record = e;
    }
  }
  return { distance: sqrt(distance), height, record };
}
export function margin(x, z) {
  let free = nearestPath(x, z).distance - 1.412;
  for (const f of foundations) free = min(free, Math.hypot(x - f.x, z - f.z) - f.radius);
  return free;
}

// Outer shelves carry the high overlooks, the fern promontory and a dry nesting beach.
const points = [
  [0, 0.7, 1.28],
  [3.19, 1.2, 1.29],
  [6.473, 4.538, 1.267],
  [8.104, 3.64, 0.963],
  [10.062, 3.291, 0.936],
  [12.434, 0.74, 0.627],
  [14.184, 3.928, 1.019],
  [16.103, 3.616, 1.129],
  [18.974, 4.195, 1.009],
  [22.067, 1.82, 1.394],
  [25.525, 1.978, 1.066],
  [27.847, 0.561, 0.891],
  [30.126, 0.799, 0.821],
  [33.936, 0.424, 0.766],
];
export function coastline(i) {
  let w = 2.542 + 0.321 * cos(i * 2.52) + 0.197 * sin(i * 5.37) + 0.11 * sin(i * 10.32);
  for (const [id, h, length] of points) w += h * bump(diff(id, i) / length);
  return radius(i) + w;
}
export const riverX = (z) => 0.18 - 2.121 * bump((z - 8.79) / 2.693) + 0.293 * sin(z * 1.18);
export const riverWidth = (z) => 1.03 + 0.656 * bump((z - 9.754) / 2.008) + 0.32 * sin(z * 1.32 + 0.08);
export const lagoon = (x, z) =>
  Math.hypot((x + 12.924 + 0.923 * sin(z * 0.58)) / 6.892, (z - 1.736 + 0.836 * sin(x * 0.454)) / 4.933);
export const pond = (x, z) => Math.hypot((x - 1.413) / 4.174, (z - 2.226) / 3.467);
export function ground(x, z) {
  const i = angleOf(x, z),
    r = Math.hypot(x / 1.095, z / 0.925),
    border = coastline(i) - r;
  const main = radius(i),
    h = elevation(i),
    d = main - r;
  let y = 1.176 + 0.316 * sin(x * 0.678 + cos(z * 0.778)) + 0.238 * cos(z * 0.492 + 0.64 * sin(x * 1.5));
  // Long toe ridges radiate from the peak. The centre and canyon have different elevation fields.
  y += 2.466 * exp(-((x + 2.86) ** 2 * 0.016 + (z + 6.379) ** 2 * 0.026));
  y += 2.61 * exp(-((x - 9.3) ** 2 * 0.029 + (z + 4.638) ** 2 * 0.043));
  y += 1.926 * exp(-((x - 8.297) ** 2 * 0.033 + (z - 6.186) ** 2 * 0.076));
  y += 1.52 * exp(-((x + 12.04) ** 2 * 0.045 + (z + 6.87) ** 2 * 0.084));
  y += 1.874 * exp(-((x + 1.85) ** 2 * 0.091 + (z - 5.712) ** 2 * 0.191));
  y += 0.102 * sin(x * 2.4 + sin(z * 1.548)) * cos(z * 2.442 + x * 0.482);
  y = mix(y, -0.798, ease((1.139 - lagoon(x, z)) / 0.267));
  y = mix(y, 1.148, ease((1.198 - pond(x, z)) / 0.33));
  if (z > 7.555) {
    const riverBank = abs(x - riverX(z)) - riverWidth(z);
    y = mix(y, 0.386 + 0.196 * ease((z - 10) / 3), ease((0.427 - riverBank) / 0.817));
  }
  y = mix(y, h, ease((5.966 - d) / 4.471));
  const branch = nearestPath(x, z, inland);
  if (branch.distance < 3.74) {
    const platform = branch.record.suspended;
    const desired = platform ? min(y, branch.height - 0.162) : branch.height - 0.078;
    y = mix(y, desired, ease((3.42 - branch.distance) / 2.111));
  }
  // Keep each terrace flat under the dinosaur's feet and feather it into the hill.
  for (const f of foundations) {
    const dx = x - f.x,
      dz = z - f.z,
      reach = f.radius + 1.167;
    if (dx * dx + dz * dz > reach * reach) continue;
    y = mix(y, f.y, ease((reach - Math.hypot(dx, dz)) / 1.368));
  }
  if (d < -0.07) y = mix(y, 0.143, ease((1.76 - border) / 1.682));
  if (border < 0.061) y -= 1.749 * ease((0.061 - border) / 0.663);
  return y;
}
