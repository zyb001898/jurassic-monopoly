import { group, box, cyl, rock, egg, rod } from './sculpt.js';

// Small exhibits sit on the inside edge of their corresponding path space.
const sites = {
  2: 'tent',
  3: 'post',
  6: 'palm',
  8: 'stegosaur',
  10: 'nursery',
  11: 'storm',
  13: 'bones',
  14: 'mesa',
  16: 'amber',
  17: 'pier',
  19: 'dig',
  20: 'lookout',
  22: 'spring',
  23: 'basalt',
  24: 'sail',
  26: 'timber',
  28: 'tent',
  29: 'rockfall',
  31: 'tracks',
  32: 'ichthyosaur',
  34: 'arch',
  35: 'petrified',
};
function platform(g, len = 1.6) {
  for (let i = 0; i < 6; i++)
    box(
      g,
      i % 2 ? '#bb966b' : '#d0ae7a',
      ((i - 2.5) * len) / 6,
      0.2,
      0,
      len / 6 - 0.023,
      0.11,
      0.65,
    );
  for (const x of [-len * 0.42, len * 0.42])
    for (const z of [-0.24, 0.24]) cyl(g, '#866748', x, 0.1, z, 0.052, 0.062, 0.22, 8);
}
function ribs(g, offset = 0) {
  rod(g, '#bfa67e', [-0.72, 0.11, offset], [0.74, 0.21, offset], 0.079, 0.06);
  for (let i = 0; i < 6; i++) {
    const x = -0.48 + i * 0.18,
      r = 0.31 - 0.024 * i;
    for (const side of [-1, 1]) {
      rod(g, '#f1dfae', [x, 0.13, offset], [x + 0.03, 0.34, offset + side * r], 0.045);
      rod(
        g,
        '#ecdbb1',
        [x + 0.03, 0.34, offset + side * r],
        [x + 0.055, 0.5, offset + side * r * 0.8],
        0.043,
        0.027,
      );
    }
  }
}
function tent(g, blue) {
  const roof = blue ? '#367d80' : '#b9724d';
  for (const k of [-1, 1]) {
    const panel = box(g, roof, k * 0.25, 0.39, 0, 0.74, 0.08, 1.1);
    panel.rotation.z = -k * 0.78;
    rod(g, '#a38356', [0, 0.68, 0.52], [k * 0.67, 0.04, 0.73], 0.022);
  }
  cyl(g, '#7d6d47', 0, 0.34, 0.47, 0.04, 0.045, 0.69);
  box(g, '#c1a775', 0.78, 0.17, 0.15, 0.34, 0.31, 0.4, true);
}
function miniReptile(g, sea) {
  const c = sea ? '#497d91' : '#779f72',
    accent = sea ? '#76b0ad' : '#bd8154';
  egg(g, c, 0, sea ? 0.22 : 0.39, 0, 0.62, 0.27, 0.25);
  rod(g, c, [-0.47, 0.35, 0], [-1.0, sea ? 0.53 : 0.33, -0.08], 0.16, 0.015);
  egg(g, c, 0.56, sea ? 0.25 : 0.31, 0, 0.29, 0.16, 0.17);
  egg(g, '#323e35', 0.63, sea ? 0.3 : 0.36, 0.145, 0.04);
  if (sea) {
    egg(g, c, 0.81, 0.21, 0, 0.23, 0.07, 0.103);
    cyl(g, accent, -0.06, 0.58, 0, 0.009, 0.15, 0.44, 3);
    for (const k of [-1, 1]) egg(g, c, 0.22, 0.18, k * 0.27, 0.16, 0.05, 0.3);
  } else {
    for (let i = 0; i < 6; i++) {
      const plate = rock(
        g,
        accent,
        -0.48 + i * 0.17,
        0.62 + Math.sin(i * 0.66) * 0.1,
        0,
        0.155,
        0.16 + Math.sin(i * 0.6) * 0.09,
        0.068,
      );
      plate.rotation.z = -0.24;
    }
    for (const k of [-1, 1])
      for (const j of [-1, 1]) cyl(g, c, k * 0.33, 0.19, j * 0.16, 0.075, 0.083, 0.27, 9);
  }
}
export function addSite(parent, t) {
  const kind = sites[t.id];
  if (!kind) return null;
  const side = Math.floor(t.id / 9),
    dir = [
      [0, -1],
      [-1, 0],
      [0, 1],
      [1, 0],
    ][side];
  const x = t.x + dir[0] * 1.62,
    z = t.z + dir[1] * 1.62;
  const g = group(parent, x, 0.62, z);
  g.rotation.y = (side * Math.PI) / 2;
  const stone = '#a1987d',
    wood = '#916d48',
    bone = '#f1d7a3',
    teal = '#65b4b0';
  switch (kind) {
    case 'tent':
      tent(g, t.id === 28);
      break;
    case 'post':
    case 'storm':
    case 'rockfall': {
      rod(g, wood, [-0.28, 0, 0], [-0.28, 1.12, 0], 0.058);
      const sign = box(
        g,
        kind === 'post' ? '#638764' : '#bb8551',
        -0.25,
        0.85,
        0,
        0.68,
        0.33,
        0.1,
        true,
      );
      sign.rotation.z = kind === 'storm' ? -0.2 : 0.06;
      if (kind === 'post') {
        box(g, '#c3905f', 0.31, 0.45, 0.08, 0.4, 0.32, 0.34, true);
        cyl(g, wood, 0.31, 0.2, 0.08, 0.05, 0.06, 0.38);
      } else
        for (let i = 0; i < 3; i++)
          rock(
            g,
            i % 2 ? '#a49272' : stone,
            i * 0.25 - 0.02,
            0.19,
            (i % 2) * 0.18,
            0.29,
            0.22 + i * 0.06,
            0.22,
          );
      break;
    }
    case 'palm':
      for (const k of [-1, 1]) {
        const trunk = group(g, k * 0.33, 0, k * 0.09);
        cyl(trunk, wood, 0, 0.34, 0, 0.11, 0.14, 0.66, 8);
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const leaf = egg(
            trunk,
            i % 2 ? '#739655' : '#507f56',
            Math.cos(a) * 0.23,
            0.68,
            Math.sin(a) * 0.23,
            0.34,
            0.055,
            0.12,
          );
          leaf.rotation.y = -a;
        }
      }
      break;
    case 'stegosaur':
      miniReptile(g, false);
      break;
    case 'nursery': {
      box(g, '#b6996b', 0, 0.12, 0, 1.33, 0.18, 0.8, true);
      box(g, '#96c7ad', 0, 0.48, 0, 1.05, 0.5, 0.6, true);
      for (const x of [-0.55, 0, 0.55]) {
        for (const z of [-0.32, 0.32]) rod(g, '#e1d5ac', [x, 0.2, z], [x, 0.76, z], 0.026);
        for (const k of [-1, 1]) rod(g, '#e9ddba', [x, 0.76, k * 0.32], [x, 0.98, 0], 0.03);
      }
      rod(g, bone, [-0.59, 0.98, 0], [0.59, 0.98, 0], 0.04);
      break;
    }
    case 'bones':
      egg(g, '#c6ac79', 0, 0.02, 0, 0.88, 0.07, 0.48);
      ribs(g);
      break;
    case 'mesa':
    case 'arch': {
      const columns = kind === 'arch' ? [-0.48, 0.48] : [-0.22, 0.25];
      for (const [i, x] of columns.entries()) {
        const h = kind === 'arch' ? 1 : 0.74 + i * 0.27;
        for (let j = 0; j < 3; j++)
          cyl(
            g,
            ['#ad8060', '#c9956d', '#d7af7d'][j],
            x,
            h * (0.13 + j * 0.28),
            0,
            0.3 - j * 0.028,
            0.36 - j * 0.03,
            h * 0.3,
            7,
          );
      }
      if (kind === 'arch') box(g, '#c8996a', 0, 0.95, 0, 1.27, 0.24, 0.42, true);
      break;
    }
    case 'amber':
      for (let i = 0; i < 5; i++) {
        const a = i * 2.4,
          h = 0.35 + i * 0.12;
        const shard = rock(
          g,
          i % 2 ? '#e4ad43' : '#bd782e',
          Math.cos(a) * 0.34,
          h * 0.45,
          Math.sin(a) * 0.24,
          0.24,
          h * 0.62,
          0.2,
        );
        shard.rotation.z = 0.32 * Math.sin(a);
      }
      break;
    case 'pier':
    case 'sail': {
      egg(g, teal, 0, 0.03, 0, 0.86, 0.055, 0.53);
      platform(g, kind === 'pier' ? 1.62 : 1.02);
      if (kind === 'sail') {
        const boat = group(g, 0, 0.15, 0.38);
        egg(boat, '#bc8054', 0, 0.06, 0, 0.56, 0.12, 0.15);
        rod(boat, wood, [0, 0.15, 0], [0, 1.0, 0], 0.03);
        const sail = cyl(boat, '#f6e4ab', 0.14, 0.64, 0, 0, 0.32, 0.64, 3);
        sail.scale.z = 0.15;
      } else
        for (const x of [-0.62, 0.62]) {
          rod(g, wood, [x, 0.2, 0.27], [x, 0.72, 0.27], 0.038);
          egg(g, bone, x, 0.76, 0.27, 0.074);
        }
      break;
    }
    case 'dig':
      box(g, '#c5a473', 0, 0.06, 0, 1.4, 0.11, 0.78, true);
      ribs(g);
      rod(g, wood, [0.53, 0.1, 0.36], [0.53, 0.95, 0.36], 0.035);
      box(g, '#c2784f', 0.68, 0.85, 0.36, 0.29, 0.17, 0.025);
      break;
    case 'lookout': {
      platform(g);
      for (const k of [-1, 1]) rod(g, wood, [k * 0.34, 0.24, 0], [0, 0.73, 0], 0.055);
      const scope = rod(g, '#5b827e', [-0.35, 0.77, -0.12], [0.41, 1.02, 0.14], 0.12, 0.17);
      scope.rotation.y = 0.18;
      break;
    }
    case 'spring':
    case 'ichthyosaur':
      egg(g, kind === 'spring' ? '#dbc598' : '#9dc3ad', 0, 0.04, 0, 0.92, 0.105, 0.54);
      egg(g, teal, 0, 0.116, 0, 0.76, 0.066, 0.43);
      if (kind === 'spring') {
        for (let i = 0; i < 4; i++) {
          egg(
            g,
            '#d1e5cf',
            0.23 * Math.sin(i * 2.2),
            0.2 + 0.12 * i,
            0.14 * Math.cos(i),
            0.079,
            0.11,
            0.088,
          );
        }
        rock(g, stone, 0.66, 0.18, 0.13, 0.22, 0.23, 0.19);
      } else miniReptile(group(g, 0, 0.05, 0), true);
      break;
    case 'basalt':
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4,
          h = 0.32 + (i % 4) * 0.2;
        cyl(
          g,
          i % 2 ? '#727b71' : '#858477',
          Math.cos(a) * (i < 2 ? 0.19 : 0.44),
          h / 2,
          Math.sin(a) * 0.3,
          0.19,
          0.22,
          h,
          6,
        );
      }
      break;
    case 'timber':
      for (let i = 0; i < 3; i++) {
        const y = i === 2 ? 0.4 : 0.17,
          z = i === 2 ? 0 : (i - 0.5) * 0.35;
        rod(g, wood, [-0.67, y, z], [0.67, y, z], 0.17);
        rod(g, bone, [0.67, y, z], [0.69, y, z], 0.135);
      }
      for (const x of [-0.38, 0.38]) box(g, '#5f775d', x, 0.06, 0, 0.13, 0.1, 0.88);
      break;
    case 'tracks':
      egg(g, '#c8aa7c', 0, 0.04, 0, 0.86, 0.07, 0.45);
      for (let i = 0; i < 3; i++) {
        const foot = group(g, i * 0.43 - 0.47, 0.11, ((i % 2) - 0.5) * 0.25);
        egg(foot, '#967c59', 0, 0, 0, 0.13, 0.02, 0.095);
        for (let j = -1; j <= 1; j++) egg(foot, '#967c59', 0.13, 0, j * 0.075, 0.09, 0.02, 0.035);
      }
      break;
    case 'petrified':
      for (let i = 0; i < 3; i++) {
        const h = 0.45 + i * 0.21,
          x = (i - 1) * 0.4;
        cyl(g, i % 2 ? '#ada88e' : '#aea38a', x, h / 2, (i % 2) * 0.23, 0.105, 0.15, h, 7);
        rod(
          g,
          stone,
          [x, h * 0.55, (i % 2) * 0.23],
          [x + 0.22, h * 0.82, (i % 2) * 0.23 - 0.13],
          0.071,
          0.04,
        );
      }
      break;
  }
  return { x, z };
}
