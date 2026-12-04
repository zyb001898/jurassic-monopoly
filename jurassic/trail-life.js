import { group, cyl, egg, rod, rock } from './sculpt.js';

function grasses(p, color) {
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4,
      blade = egg(p, color, Math.cos(a) * 0.095, 0.18, Math.sin(a) * 0.095, 0.045, 0.235, 0.065);
    blade.rotation.x = Math.sin(a) * 0.48;
    blade.rotation.z = -Math.cos(a) * 0.48;
  }
}
function wildflowers(p, palette) {
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.19,
      z = Math.sin(i * 2.5) * 0.16,
      h = 0.23 + i * 0.07;
    rod(p, '#608353', [x, 0, z], [x, h, z], 0.024, 0.016);
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 0.4;
      egg(p, palette, x + 0.065 * Math.cos(a), h, z + 0.065 * Math.sin(a), 0.065, 0.044, 0.06);
    }
    egg(p, '#efba50', x, h + 0.03, z, 0.048);
  }
}
function smallDino(p, color) {
  egg(p, color, 0, 0.26, 0, 0.32, 0.19, 0.16);
  egg(p, color, 0.25, 0.48, 0, 0.2, 0.16, 0.145);
  rod(p, color, [0.12, 0.3, 0], [0.24, 0.48, 0], 0.11, 0.1);
  rod(p, color, [-0.24, 0.27, 0], [-0.56, 0.35, -0.03], 0.107, 0.014);
  for (const k of [-1, 1]) {
    egg(p, '#353d31', 0.31, 0.5, k * 0.127, 0.03);
    egg(p, color, -0.09, 0.12, k * 0.12, 0.085, 0.125, 0.07);
    egg(p, '#d4c696', -0.065, 0.045, k * 0.12, 0.105, 0.048, 0.076);
  }
  for (let i = 0; i < 4; i++) rock(p, '#b5bf72', -0.19 + i * 0.092, 0.43, 0, 0.055, 0.082, 0.055);
}
function heron(p) {
  for (const k of [-1, 1]) rod(p, '#b18553', [k * 0.06, 0.02, 0], [k * 0.06, 0.37, 0.02], 0.023);
  egg(p, '#e4dfb9', 0, 0.41, 0, 0.145, 0.145, 0.23);
  rod(p, '#eee5cc', [0, 0.43, 0.1], [0.01, 0.68, 0.16], 0.07, 0.057);
  egg(p, '#eee5cc', 0.01, 0.7, 0.17, 0.1, 0.1, 0.11);
  rod(p, '#c68546', [0.01, 0.69, 0.23], [0.01, 0.67, 0.46], 0.044, 0.004);
  for (const k of [-1, 1]) egg(p, '#304a3c', 0.01 + k * 0.083, 0.73, 0.19, 0.021);
}
function nest(p) {
  cyl(p, '#ac8a5c', 0, 0.065, 0, 0.28, 0.24, 0.11, 12);
  for (let i = 0; i < 3; i++) {
    const x = Math.cos(i * 2.1) * 0.13,
      z = Math.sin(i * 2.1) * 0.12;
    egg(p, '#eee1b6', x, 0.18, z, 0.086, 0.12, 0.083);
    egg(p, '#b9ae7c', x + 0.045, 0.23, z + 0.052, 0.023, 0.025, 0.015);
  }
}
function fern(p) {
  for (let i = 0; i < 7; i++) {
    const a = i * 0.898;
    rod(p, '#78905b', [0, 0.04, 0], [Math.cos(a) * 0.37, 0.32, Math.sin(a) * 0.37], 0.026, 0.012);
    for (let j = 1; j < 4; j++) {
      const d = j * 0.09,
        l = egg(
          p,
          j % 2 ? '#7b9c60' : '#629360',
          Math.cos(a) * d,
          0.06 + j * 0.067,
          Math.sin(a) * d,
          0.135 - j * 0.014,
          0.038,
          0.08,
        );
      l.rotation.y = -a;
    }
  }
}
export function addTrailLife(root, t) {
  const side = Math.floor(t.id / 9),
    inward = [
      [0, -1],
      [-1, 0],
      [0, 1],
      [1, 0],
    ][side];
  // Props occupy the grassy shoulder. The stamped name and pawn slot stay free.
  const tangent = [-inward[1], inward[0]];
  const g = group(
    root,
    t.x + inward[0] * 1.06 + tangent[0] * 0.42,
    0.61,
    t.z + inward[1] * 1.06 + tangent[1] * 0.42,
  );
  g.rotation.y = t.id * 0.73;
  const meadow = ['#d6a85c', '#dec08b', '#e5d5a7', '#c78a77', '#d7bd7d', '#e3d3b7'][t.group];
  grasses(
    group(g, -0.2, 0, -0.08),
    ['#8fa46c', '#749357', '#9eaa75', '#99965c', '#6e9c7a', '#939d72'][t.group],
  );
  if ([1, 4, 8, 18, 26].includes(t.id))
    smallDino(group(g, 0.24, 0, 0.1), t.group % 2 ? '#b58d5d' : '#75a384');
  else if ([9, 17, 24, 31, 32].includes(t.id)) heron(group(g, 0.18, 0, 0.16));
  else if ([3, 12, 19, 28].includes(t.id)) nest(group(g, 0.2, 0, 0.1));
  else if ([2, 6, 10, 13, 34, 35].includes(t.id)) fern(group(g, 0.19, 0, 0.08));
  else wildflowers(group(g, 0.1, 0, 0.13), meadow);
}
