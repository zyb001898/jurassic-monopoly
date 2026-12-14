// Spectacles are projections of an existing park event. They never read or
// advance the match RNG, write to its state or change an economic effect.
import { PARK_EVENTS } from '../park.js';
import { pi, sin, cos, smooth, clamp } from './kit.js';

export const views = [
  ['migration', 1, '七只无齿翼龙排成人字形，沿着海岸迎着夕阳滑翔。'],
  ['meteor', 2, '夜空里会陆续出现长短不同的流星。'],
  ['storm', 0, '海风吹斜雨丝，乌云压低，沿岸的灯亮起来。'],
  ['airdrop', 0, '巡护站的补给箱正挂着降落伞落向各处空地。'],
  ['anniversary', 2, '海岸边升起星火，在火山两侧绽放。'],
].map(([id, day, tip]) => ({ ...PARK_EVENTS.find((e) => e.id === id), day, tip }));

export function sceneOf(s) {
  const id =
    s?.phase === 'roam'
      ? s.scenery
      : s?.phase !== 'finished' && s?.round === s?.parkEvent?.round
        ? s?.parkEvent?.id
        : '';
  return views.find((e) => e.id === id);
}

// Flight paths are in metres, +X along the animal's spine. Later birds
// travel on widening tracks and pass the same headland a little later.
export function flockPath(t, i) {
  const row = Math.ceil(i / 2),
    side = i % 2 ? -1 : 1;
  const a = 0.287 + t * 0.192 - row * 0.287 + (i % 2) * 0.013;
  const sway = row * side * (1.868 + 0.076 * sin(t * 0.72 + row * 0.98));
  const rx = 20.22 + sway,
    rz = 15.06 + sway;
  const x = rx * sin(a),
    z = rz * cos(a);
  const y = 15.13 - 0.794 * row * side + 0.477 * sin(2 * a + i * 0.231) + 0.179 * sin(t * 1.56 - i * 0.22);
  const ds = row * side * 0.076 * 0.72 * cos(t * 0.72 + row * 0.98);
  const dx = rx * 0.192 * cos(a) + ds * sin(a),
    dz = -rz * 0.192 * sin(a) + ds * cos(a);
  const yaw = Math.atan2(-dz, dx);
  const bank = -0.057 - 0.293 * (1 - Math.abs(cos(a))) + 0.107 * sin(t * 0.813 + i * 0.535);
  return { x, y, z, yaw, bank, scale: (i ? 0.505 : 0.626) * (1 + sin(i * 3.35) * 0.114) };
}

export const drops = [
  // Aim for the shoreline clearings, leaving the four route gates open.
  [-17, 5, 1.72],
  [13, 3, 2.94],
  [4, -11, 3.95],
];
export function descent(t, i) {
  const [x, z, y] = drops[i];
  const u = (((t * 0.071 + 0.148 + i * 0.33333) % 1) + 1) % 1;
  const k = smooth(u / 0.076) * (1 - smooth((u - 0.915) / 0.085));
  const sway = sin(u * 8 * pi + i * 1.163);
  return {
    x: x - 5.9 * (1 - u) + 0.56 * sway,
    y: y + 16.9 * (1 - u),
    z: z + 1.687 * (1 - u) + 0.413 * cos(u * 6 * pi + i),
    yaw: sin(i * 2 + u * 5.38) * 0.273 - 0.4,
    swing: -0.114 * sway,
    size: clamp(k),
  };
}
