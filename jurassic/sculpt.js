import * as T from '../dist/vendor/three.module.js';
import { RoundedBoxGeometry } from '../dist/vendor/addons/geometries/RoundedBoxGeometry.js';
import { ceramicCharacter, poseCeramicCharacter } from '../dist/ceramic-cast.js';
import { CAST } from './park.js';

const mats = new Map(),
  geos = new Map();
function geom(key, fn) {
  if (!geos.has(key)) geos.set(key, fn());
  return geos.get(key);
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
export function mat(color) {
  if (!mats.has(color)) mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.8 }));
  return mats.get(color);
}
function part(p, geometry, color, x, y, z, sx, sy, sz) {
  const m = new T.Mesh(geometry, typeof color === 'string' ? mat(color) : color);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  p.add(m);
  return m;
}
export function egg(p, c, x, y, z, sx, sy = sx, sz = sx) {
  return part(
    p,
    geom('egg', () => new T.SphereGeometry(1, 14, 10)),
    c,
    x,
    y,
    z,
    sx,
    sy,
    sz,
  );
}
export function rock(p, c, x, y, z, sx, sy, sz) {
  return part(
    p,
    geom('rock', () => new T.IcosahedronGeometry(1, 0)),
    c,
    x,
    y,
    z,
    sx,
    sy,
    sz,
  );
}
export function box(p, c, x, y, z, w, h, d, soft = false) {
  const geometry = soft
    ? geom(
        'box' + [w, h, d],
        () => new RoundedBoxGeometry(w, h, d, 2, Math.min(0.16, w / 5, h / 3, d / 5)),
      )
    : geom('box', () => new T.BoxGeometry(1, 1, 1));
  return part(p, geometry, c, x, y, z, soft ? 1 : w, soft ? 1 : h, soft ? 1 : d);
}
export function cyl(p, c, x, y, z, rTop, rBot, h, n = 16) {
  return part(
    p,
    geom('cyl' + [rTop, rBot, h, n], () => new T.CylinderGeometry(rTop, rBot, h, n)),
    c,
    x,
    y,
    z,
    1,
    1,
    1,
  );
}
export function rod(p, c, a, b, r, end = r) {
  const v = new T.Vector3(...a),
    w = new T.Vector3(...b),
    d = w.clone().sub(v),
    m = cyl(p, c, 0, 0, 0, end, r, 1, 10);
  m.position.copy(v.add(w).multiplyScalar(0.5));
  m.scale.y = d.length();
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  return m;
}
function face(p, z, y, spread = 0.25) {
  for (const side of [-1, 1]) {
    egg(p, '#29332c', side * spread, y, z, 0.07, 0.088, 0.042);
    egg(p, '#fff5d2', side * spread - 0.016, y + 0.029, z + 0.035, 0.019);
  }
}
export function pawn(p, id, color) {
  const g = group(p),
    body = group(g);
  cyl(g, color, 0, 0.06, 0, 0.61, 0.68, 0.12, 24);
  if (CAST[id].model) {
    const orig = ceramicCharacter(CAST[id].model);
    body.add(orig);
    const bounds = new T.Box3().setFromObject(orig);
    const scale = 1.68 / (bounds.max.y - bounds.min.y);
    orig.scale.setScalar(scale);
    orig.position.y = 0.13 - bounds.min.y * scale;
    return {
      g,
      pose: (t, m, k) =>
        poseCeramicCharacter(orig, {
          time: t,
          moving: m,
          mood: k === 'laugh' ? 'happy' : null,
          reduced: false,
        }),
    };
  }
  const armL = group(body, -0.46, 0.88, 0),
    armR = group(body, 0.46, 0.88, 0);
  const skin = '#ffdbab',
    blue = '#387fa8',
    ink = '#263d4d',
    cream = '#fbf1d5',
    tan = '#cb8a45',
    orange = '#eda741';
  if (id === 'dog') {
    egg(body, tan, 0, 0.74, 0, 0.52, 0.6, 0.43);
    egg(body, tan, 0, 1.29, 0.01, 0.58, 0.47, 0.44);
    for (const k of [-1, 1]) {
      const ear = cyl(body, tan, k * 0.38, 1.72, -0.035, 0.028, 0.21, 0.46, 3);
      ear.rotation.z = -k * 0.2;
      cyl(body, '#92552e', k * 0.38, 1.72, 0.048, 0.012, 0.122, 0.29, 3);
      egg(body, tan, k * 0.27, 0.25, 0.09, 0.18, 0.17, 0.23);
    }
    egg(body, cream, 0, 1.09, 0.34, 0.37, 0.23, 0.18);
    egg(body, '#3f362c', 0, 1.22, 0.53, 0.11, 0.075, 0.05);
    face(body, 0.419, 1.36);
    egg(armL, tan, -0.1, -0.14, 0.19, 0.16, 0.23, 0.17);
    egg(armR, tan, 0.1, -0.14, 0.19, 0.16, 0.23, 0.17);
    const shield = group(armL, -0.17, -0.02, 0.34);
    egg(shield, '#f4c88b', 0, 0, 0, 0.32, 0.4, 0.09);
    egg(shield, '#488b8b', 0, 0.015, 0.067, 0.26, 0.33, 0.045);
    egg(shield, '#fad18b', 0, 0.03, 0.12, 0.08);
    const sword = group(armR, 0.18, -0.05, 0.19);
    sword.rotation.z = -0.29;
    box(sword, '#674633', 0, 0.1, 0, 0.1, 0.36, 0.1);
    box(sword, '#ddb35e', 0, 0.25, 0, 0.36, 0.085, 0.12, true);
    box(sword, '#c0d9dc', 0, 0.52, 0, 0.14, 0.46, 0.078);
    cyl(sword, '#dce8e4', 0, 0.82, 0, 0, 0.105, 0.17, 4);
  } else if (id === 'penguin') {
    egg(body, ink, 0, 0.8, 0, 0.51, 0.66, 0.46);
    egg(body, cream, 0, 0.7, 0.34, 0.37, 0.46, 0.14);
    egg(body, ink, 0, 1.45, 0, 0.59, 0.52, 0.45);
    egg(body, skin, 0, 1.42, 0.36, 0.4, 0.35, 0.14);
    for (let i = -1; i <= 1; i++) egg(body, '#343331', i * 0.18, 1.64, 0.44, 0.14, 0.1, 0.055);
    egg(body, orange, 0, 1.81, 0.36, 0.21, 0.11, 0.18);
    face(body, 0.492, 1.43, 0.17);
    for (const k of [-1, 1]) {
      egg(body, orange, k * 0.27, 0.22, 0.14, 0.22, 0.13, 0.28);
      egg(k < 0 ? armL : armR, ink, k * 0.11, -0.15, 0, 0.15, 0.35, 0.18).rotation.z = k * 0.3;
    }
  } else {
    cyl(body, ink, 0, 0.62, 0, 0.34, 0.58, 0.68, 20);
    egg(body, cream, 0, 0.65, 0.39, 0.3, 0.33, 0.085);
    cyl(body, cream, 0, 0.33, 0, 0.53, 0.57, 0.1, 20);
    egg(body, blue, 0, 1.37, 0, 0.56, 0.54, 0.44);
    egg(body, skin, 0, 1.31, 0.32, 0.41, 0.36, 0.18);
    for (const k of [-1, 1]) {
      egg(body, blue, k * 0.42, 1.23, 0.19, 0.14, 0.35, 0.2);
      egg(body, ink, k * 0.23, 0.2, 0.06, 0.15, 0.13, 0.21);
    }
    for (let i = -2; i <= 2; i++) {
      egg(body, cream, i * 0.18, 1.8 + 0.08 * (1 - Math.abs(i) / 2), -0.02, 0.15, 0.13, 0.22);
      egg(body, blue, i * 0.13, 1.55 + (0.08 * i) / 2, 0.39, 0.14, 0.12, 0.1);
    }
    face(body, 0.492, 1.34, 0.17);
    rod(body, blue, [0, 0.4, -0.25], [0.45, 0.55, -0.82], 0.17, 0.12);
    for (const k of [-1, 1])
      egg(body, blue, 0.45 + k * 0.17, 0.59, -0.82, 0.25, 0.1, 0.13).rotation.z = k * 0.35;
    for (const arm of [armL, armR]) {
      egg(arm, cream, 0, 0, 0, 0.19, 0.18, 0.18);
      egg(arm, skin, 0, -0.12, 0.14, 0.13, 0.19, 0.15);
    }
    cyl(armL, '#8ea6a6', 0, -0.15, 0.34, 0.28, 0.16, 0.18);
    cyl(armL, cream, 0, -0.048, 0.34, 0.245, 0.24, 0.03);
    rod(armR, '#ad774d', [0, -0.13, 0.18], [-0.24, 0.17, 0.4], 0.035);
  }
  return {
    g,
    pose(t, m, k) {
      body.rotation.z = Math.sin(t * (m ? 11 : 2)) * (m ? 0.11 : 0.02);
      body.position.y = m ? 0.09 * Math.abs(Math.sin(t * 9)) : 0;
      armL.rotation.z = k === 'guard' ? 0.7 : k === 'chirp' ? -0.65 : 0;
      armR.rotation.z = k === 'blade' ? -0.7 : k === 'chirp' ? 0.65 : 0;
      armR.rotation.x = k === 'bowl' ? -0.7 - 0.6 * Math.sin(t * 16) : 0;
    },
  };
}
export function tree(p, x, z, size, style = 0) {
  const g = group(p, x, 0.57, z);
  g.scale.setScalar(size);
  const greens = ['#528957', '#43836b', '#79a85c', '#407c56'];
  rod(g, '#846246', [0, 0, 0], [0.06, 1.25, 0], 0.12, 0.07);
  if (style === 1) {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047;
      const leaf = egg(
        g,
        greens[i % 4],
        Math.cos(a) * 0.38,
        1.23,
        Math.sin(a) * 0.38,
        0.62,
        0.095,
        0.2,
      );
      leaf.rotation.y = -a;
      leaf.rotation.z = -0.22;
    }
  } else if (style === 2) {
    for (let i = 0; i < 3; i++)
      cyl(g, greens[(i + 1) % 4], 0, 0.72 + i * 0.4, 0, 0.025, 0.68 - i * 0.15, 0.8, 7);
  } else {
    for (let i = 0; i < 3; i++)
      egg(
        g,
        greens[(i + style) % 4],
        Math.cos(i * 2.1) * 0.3,
        1.12 + i * 0.17,
        Math.sin(i * 2.1) * 0.28,
        0.55,
        0.66,
        0.53,
      );
  }
}
export function dinosaur(p, kind, x, z, angle, scale) {
  const root = group(p, x, 0.6, z);
  root.rotation.y = angle;
  root.scale.setScalar(scale);
  const body = group(root),
    legs = [],
    wings = [];
  const head = group(body);
  const tail = group(body, -0.66, 1.22, 0);
  const colors = {
    long: ['#6fab88', '#d7dc9b'],
    horn: ['#d29761', '#fae4a7'],
    rex: ['#9ab56b', '#e7daa5'],
    wing: ['#ca7751', '#e6b57c'],
  };
  const [c, light] = colors[kind];
  if (kind === 'wing') {
    egg(body, c, 0, 0.3, 0, 0.66, 0.25, 0.29);
    rod(head, c, [0.25, 0.35, 0], [0.69, 0.55, 0], 0.19, 0.13);
    egg(head, c, 0.71, 0.56, 0, 0.26, 0.19, 0.18);
    rod(head, light, [0.79, 0.54, 0], [1.44, 0.49, 0], 0.15, 0.01);
    rod(head, c, [0.61, 0.64, 0], [0.2, 0.99, 0], 0.135, 0.008);
    for (const k of [-1, 1]) {
      const w = group(body, 0, 0.38, k * 0.1);
      wings.push(w);
      const verts = [
        0.34,
        0,
        0,
        0.44,
        0.22,
        k * 0.91,
        -0.42,
        0,
        k * 0.62,
        0.44,
        0.22,
        k * 0.91,
        -0.32,
        -0.1,
        k * 2.35,
        -0.42,
        0,
        k * 0.62,
        -0.42,
        0,
        k * 0.62,
        -0.32,
        -0.1,
        k * 2.35,
        -0.78,
        -0.11,
        k * 1.09,
      ];
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
      geo.computeVertexNormals();
      const mesh = new T.Mesh(
        geo,
        new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, flatShading: true }),
      );
      mesh.castShadow = true;
      w.add(mesh);
      rod(w, light, [0.22, 0.035, 0], [0.44, 0.23, k * 0.91], 0.055, 0.035);
      rod(w, light, [0.44, 0.22, k * 0.91], [-0.32, -0.1, k * 2.35], 0.04, 0.009);
      egg(head, '#2c382c', 0.77, 0.62, k * 0.162, 0.043);
    }
  } else {
    const biped = kind === 'rex',
      long = kind === 'long';
    egg(body, c, 0, 1.21, 0, 0.99, 0.58, 0.52);
    egg(body, light, 0.1, 1.04, 0.01, 0.73, 0.39, 0.48);
    rod(tail, c, [0, 0, 0], [-0.83, -0.09, 0], 0.34, 0.18);
    rod(tail, c, [-0.83, -0.09, 0], [-1.61, 0.14, -0.1], 0.18, 0.015);
    for (const k of [-1, 1])
      for (const j of [-1, 1]) {
        const leg = group(body, j * 0.53, 1.03, k * 0.3);
        legs.push(leg);
        if (biped && j > 0) {
          rod(leg, c, [0.08, 0.16, 0], [0.31, -0.2, k * 0.09], 0.1, 0.055);
          continue;
        }
        egg(leg, c, 0, -0.17, 0, biped ? 0.27 : 0.2, 0.39, 0.18);
        rod(leg, c, [-0.03, -0.29, 0], [0.04, -0.86, 0], 0.17, 0.12);
        egg(leg, c, 0.13, -0.89, 0, 0.25, 0.13, 0.16);
      }
    const hy = long ? 2.8 : biped ? 1.95 : 1.28,
      hx = long ? 1.41 : biped ? 1.13 : 1.09;
    rod(head, c, [0.51, 1.32, 0], [hx - 0.12, hy - 0.06, 0], 0.36, long ? 0.14 : 0.26);
    egg(head, c, hx, hy, 0, long ? 0.39 : 0.53, long ? 0.21 : 0.34, long ? 0.23 : 0.36);
    egg(head, light, hx + 0.16, hy - 0.16, 0, 0.3, 0.11, long ? 0.19 : 0.3);
    for (const k of [-1, 1]) {
      egg(head, '#273a30', hx + 0.08, hy + 0.066, k * (long ? 0.215 : 0.33), 0.061, 0.072, 0.038);
      egg(head, '#ffefbe', hx + 0.1, hy + 0.088, k * (long ? 0.24 : 0.353), 0.024);
    }
    if (kind === 'horn') {
      egg(head, '#b77d54', 0.78, 1.52, 0, 0.15, 0.51, 0.56);
      for (const k of [-1, 1])
        rod(head, '#fff0cf', [1.17, 1.49, k * 0.22], [1.75, 1.8, k * 0.29], 0.1, 0.015);
      rod(head, '#fff0cf', [1.52, 1.35, 0], [1.72, 1.58, 0], 0.088, 0.015);
    } else
      for (let i = 0; i < 5; i++)
        egg(
          body,
          long ? '#80b996' : '#708c58',
          -0.55 + i * 0.21,
          1.71 + 0.08 * Math.sin(i * 0.64),
          0,
          0.105,
          0.13,
          0.075,
        );
  }
  return (t) => {
    if (kind === 'wing') {
      root.position.y = 3.8 + Math.sin(t * 1.1) * 0.25;
      root.position.x = x + Math.sin(t * 0.53) * 0.64;
      wings.forEach((w, i) => (w.rotation.x = Math.sin(t * 3.2) * 0.21 * (i ? 1 : -1)));
    } else {
      head.rotation.z =
        Math.sin(t * (kind === 'long' ? 0.67 : 1.21)) * (kind === 'long' ? 0.1 : 0.055);
      tail.rotation.y = Math.sin(t * 1.45) * 0.19;
      legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 2.0 + i * 2.2) * 0.05));
    }
  };
}
