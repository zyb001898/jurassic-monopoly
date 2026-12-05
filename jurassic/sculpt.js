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
// Explorer hat shared by every pawn: khaki brim, crown and a leather band.
function safariHat(p, x, y, z, size = 1, tilt = 0) {
  const h = group(p, x, y, z);
  h.scale.setScalar(size);
  h.rotation.z = tilt;
  cyl(h, '#cfae6e', 0, 0, 0, 0.4, 0.42, 0.045, 24);
  cyl(h, '#ddc183', 0, 0.12, 0, 0.21, 0.25, 0.22, 20);
  cyl(h, '#6b4a2e', 0, 0.06, 0, 0.255, 0.255, 0.06, 20);
  egg(h, '#ddc183', 0, 0.23, 0, 0.21, 0.07, 0.21);
  return h;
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
    const width = Math.min(bounds.max.x - bounds.min.x, bounds.max.z - bounds.min.z) * scale;
    safariHat(body, 0, 1.77, 0.02, Math.max(0.75, Math.min(1.15, width / 0.95)), 0.08);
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
    safariHat(body, 0, 1.68, 0, 1.05, 0.06);
    // Leather satchel strap and pouch.
    rod(body, '#7a4f2c', [-0.34, 1.12, 0.3], [0.3, 0.55, 0.36], 0.035);
    box(body, '#8a5a32', 0.36, 0.58, 0.28, 0.2, 0.18, 0.1, true);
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
    safariHat(body, 0, 1.9, -0.02, 1.0, -0.06);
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
    safariHat(body, 0, 1.86, -0.04, 1.0, 0.05);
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
function limb(p, color, pts, radii) {
  const joints = [];
  let parent = p;
  for (let i = 0; i < pts.length - 1; i++) {
    const o = i ? pts[i - 1] : [0, 0, 0];
    const g = group(parent, pts[i][0] - o[0], pts[i][1] - o[1], pts[i][2] - o[2]);
    joints.push(g);
    rod(
      g,
      color,
      [0, 0, 0],
      [pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]],
      radii[i],
      radii[i + 1],
    );
    if (radii[i] > 0.06) egg(g, color, 0, 0, 0, radii[i], radii[i], radii[i]);
    parent = g;
  }
  return joints;
}
function eye(p, x, y, z, s = 1) {
  egg(p, '#273a30', x, y, z, 0.06 * s, 0.072 * s, 0.04 * s);
  egg(p, '#ffefbe', x + 0.014 * s, y + 0.028 * s, z + Math.sign(z) * 0.03 * s, 0.022 * s);
}
function foot(p, color, x, y, z, s = 1) {
  egg(p, color, x, y, z, 0.24 * s, 0.12 * s, 0.19 * s);
  for (const k of [-1, 0, 1])
    egg(p, '#efe2b8', x + 0.2 * s, y - 0.03 * s, z + k * 0.11 * s, 0.06 * s, 0.05 * s, 0.05 * s);
}
export function dinosaur(p, kind, x, z, angle, scale, opts = {}) {
  const root = group(p, x, 0.6, z);
  root.rotation.y = angle;
  root.scale.setScalar(scale);
  const body = group(root),
    legs = [],
    wings = [];
  const head = group(body);
  const colors = {
    long: ['#6fab88', '#d7dc9b'],
    horn: ['#d29761', '#fae4a7'],
    rex: ['#9ab56b', '#e7daa5'],
    wing: ['#ca7751', '#e6b57c'],
  };
  const [c, light] = colors[kind];
  let reactAt = -1,
    leaf = null,
    skull = null,
    neck = [],
    tail = [],
    jaw = null,
    torso = body;
  const now = () => performance.now() / 1000;
  if (kind === 'wing') {
    egg(body, c, 0, 0.3, 0, 0.62, 0.24, 0.27);
    egg(body, light, 0.04, 0.24, 0, 0.5, 0.17, 0.22);
    rod(head, c, [0.3, 0.36, 0], [0.66, 0.56, 0], 0.17, 0.12);
    egg(head, c, 0.7, 0.58, 0, 0.24, 0.17, 0.16);
    rod(head, '#f0c98a', [0.84, 0.6, 0], [1.52, 0.53, 0], 0.11, 0.012);
    rod(head, light, [0.84, 0.52, 0], [1.42, 0.47, 0], 0.07, 0.01);
    rod(head, c, [0.62, 0.66, 0], [0.16, 1.02, 0], 0.12, 0.012);
    for (const k of [-1, 1]) {
      eye(head, 0.76, 0.63, k * 0.15, 0.75);
      rod(body, c, [-0.45, 0.26, k * 0.1], [-0.88, 0.2, k * 0.15], 0.05, 0.03);
      const w = group(body, 0, 0.38, k * 0.1);
      wings.push(w);
      const verts = [
        0.34, 0, 0, 0.44, 0.22, k * 0.91, -0.42, 0, k * 0.62, 0.44, 0.22, k * 0.91, -0.32, -0.1,
        k * 2.35, -0.42, 0, k * 0.62, -0.42, 0, k * 0.62, -0.32, -0.1, k * 2.35, -0.78, -0.11,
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
      rod(w, light, [0.1, 0.03, 0], [-0.78, -0.11, k * 1.09], 0.035, 0.008);
    }
  } else if (kind === 'long') {
    egg(body, c, 0, 1.22, 0, 1.0, 0.6, 0.55);
    egg(body, light, 0.1, 1.03, 0, 0.76, 0.42, 0.5);
    neck = limb(
      body,
      c,
      [
        [0.6, 1.42, 0],
        [1.04, 2.12, 0],
        [1.4, 2.8, 0],
        [1.68, 3.36, 0],
      ],
      [0.37, 0.27, 0.2, 0.145],
    );
    skull = group(neck[neck.length - 1]);
    egg(skull, c, 0.2, 0.03, 0, 0.28, 0.16, 0.17);
    egg(skull, c, 0.42, -0.01, 0, 0.17, 0.105, 0.14);
    egg(skull, light, 0.34, -0.08, 0, 0.24, 0.055, 0.125);
    for (const k of [-1, 1]) {
      eye(skull, 0.24, 0.09, k * 0.15, 0.8);
      egg(skull, '#3d4a3a', 0.53, 0.04, k * 0.055, 0.024, 0.018, 0.018);
    }
    tail = limb(
      body,
      c,
      [
        [-0.72, 1.2, 0],
        [-1.4, 1.05, 0],
        [-2.1, 0.95, 0],
        [-2.8, 1.0, 0],
      ],
      [0.37, 0.24, 0.14, 0.02],
    );
    for (const k of [-1, 1])
      for (const j of [-1, 1]) {
        const leg = group(body, j * 0.52, 1.05, k * 0.3);
        legs.push(leg);
        egg(leg, c, 0, -0.16, 0, 0.23, 0.4, 0.2);
        rod(leg, c, [-0.02, -0.3, 0], [0.03, -0.9, 0], 0.175, 0.14);
        foot(leg, c, 0.07, -0.96, 0, 1);
      }
    for (let i = 0; i < 6; i++)
      egg(body, '#80b996', -0.55 + i * 0.22, 1.74 + 0.07 * Math.sin(i * 0.64), 0, 0.11, 0.13, 0.08);
    leaf = egg(root, '#7fae5a', 0, 0, 0, 0.13, 0.02, 0.075);
    leaf.visible = false;
  } else if (kind === 'horn') {
    egg(body, c, 0, 1.12, 0, 1.02, 0.62, 0.6);
    egg(body, light, 0.06, 0.93, 0, 0.8, 0.42, 0.54);
    tail = limb(
      body,
      c,
      [
        [-0.78, 1.1, 0],
        [-1.3, 0.9, 0],
        [-1.78, 0.74, 0],
      ],
      [0.3, 0.17, 0.02],
    );
    head.position.set(0.74, 1.2, 0);
    egg(head, c, 0.3, -0.02, 0, 0.47, 0.36, 0.39);
    rod(head, '#c9a36b', [0.62, -0.08, 0], [0.9, -0.22, 0], 0.17, 0.03);
    egg(head, light, 0.42, -0.2, 0, 0.3, 0.1, 0.28);
    const frill = group(head, 0.02, 0.3, 0);
    frill.rotation.z = 0.42;
    egg(frill, '#b77d54', 0, 0.1, 0, 0.15, 0.56, 0.68);
    egg(frill, '#c98d62', 0.04, 0.1, 0, 0.12, 0.44, 0.54);
    for (let i = 0; i < 7; i++) {
      const a = -1.2 + i * 0.4;
      egg(frill, '#f3dca8', -0.02, 0.1 + Math.cos(a) * 0.56, Math.sin(a) * 0.68, 0.075);
    }
    for (const k of [-1, 1]) {
      rod(head, '#fff0cf', [0.4, 0.2, k * 0.2], [1.0, 0.52, k * 0.27], 0.095, 0.015);
      eye(head, 0.42, 0.08, k * 0.36, 0.9);
      egg(head, c, 0.3, -0.16, k * 0.3, 0.2, 0.16, 0.12);
    }
    rod(head, '#fff0cf', [0.66, 0.1, 0], [0.84, 0.33, 0], 0.08, 0.015);
    for (const k of [-1, 1])
      for (const j of [-1, 1]) {
        const leg = group(body, j * 0.54, 0.96, k * 0.33);
        legs.push(leg);
        egg(leg, c, 0, -0.12, 0, 0.25, 0.36, 0.21);
        rod(leg, c, [0, -0.24, 0], [0.03, -0.8, 0], 0.185, 0.155);
        foot(leg, c, 0.06, -0.86, 0, 0.95);
      }
    for (let i = 0; i < 5; i++) egg(body, '#c08454', -0.5 + i * 0.24, 1.7, 0, 0.12, 0.1, 0.1);
  } else {
    torso = group(body);
    torso.rotation.z = 0.1;
    egg(torso, c, 0, 1.34, 0, 0.96, 0.56, 0.5);
    egg(torso, light, 0.12, 1.15, 0, 0.72, 0.4, 0.45);
    tail = limb(
      torso,
      c,
      [
        [-0.72, 1.3, 0],
        [-1.38, 1.2, 0],
        [-2.02, 1.17, 0],
        [-2.62, 1.22, 0],
      ],
      [0.38, 0.26, 0.15, 0.02],
    );
    rod(torso, c, [0.58, 1.5, 0], [0.96, 1.92, 0], 0.35, 0.28);
    head.position.set(0.96, 1.95, 0);
    torso.add(head);
    egg(head, c, 0.26, 0.06, 0, 0.5, 0.31, 0.34);
    egg(head, c, 0.68, 0.02, 0, 0.38, 0.2, 0.27);
    jaw = group(head, 0.04, -0.13, 0);
    egg(jaw, light, 0.44, -0.05, 0, 0.52, 0.1, 0.25);
    for (let i = 0; i < 5; i++)
      for (const k of [-1, 1]) {
        cyl(head, '#fff8e6', 0.4 + i * 0.11, -0.19, k * (0.21 - i * 0.012), 0.032, 0.004, 0.1, 6);
        cyl(jaw, '#fff8e6', 0.36 + i * 0.11, 0.05, k * (0.19 - i * 0.012), 0.004, 0.03, 0.09, 6);
      }
    for (const k of [-1, 1]) {
      egg(head, '#708c58', 0.3, 0.27, k * 0.2, 0.16, 0.07, 0.11);
      eye(head, 0.36, 0.14, k * 0.3, 1);
      egg(head, '#3d4a3a', 0.98, 0.1, k * 0.1, 0.03, 0.022, 0.022);
      rod(torso, c, [0.5, 1.2, k * 0.32], [0.84, 1.0, k * 0.36], 0.075, 0.05);
      egg(torso, c, 0.86, 0.98, k * 0.36, 0.07, 0.06, 0.05);
      const leg = group(body, -0.06, 1.18, k * 0.33);
      legs.push(leg);
      egg(leg, c, 0.06, -0.1, 0, 0.31, 0.46, 0.21);
      rod(leg, c, [0.12, -0.36, 0], [0, -0.88, 0], 0.16, 0.1);
      foot(leg, c, 0.17, -0.94, 0, 1.15);
    }
    for (let i = 0; i < 6; i++)
      egg(torso, '#708c58', -0.6 + i * 0.22, 1.83 + 0.06 * Math.sin(i * 0.64), 0, 0.1, 0.12, 0.07);
  }
  const update = (t) => {
    const u = reactAt < 0 ? 1 : (t - reactAt) / 2.6;
    const k = u <= 0 || u >= 1 ? 0 : u < 0.15 ? u / 0.15 : u > 0.78 ? (1 - u) / 0.22 : 1;
    if (u >= 1) reactAt = -1;
    if (kind === 'wing') {
      const hover = opts.hover ? 1.7 : 3.8;
      root.position.y = hover + Math.sin(t * 1.1) * (opts.hover ? 0.1 : 0.25) - 1.5 * k;
      root.position.x = x + (opts.hover ? 0 : Math.sin(t * 0.53) * 0.64);
      root.rotation.x = 0.32 * k;
      wings.forEach((w, i) => (w.rotation.x = Math.sin(t * 3.2) * 0.21 * (i ? 1 : -1)));
    } else {
      tail.forEach((j, i) => (j.rotation.y = Math.sin(t * 1.45 - i * 0.7) * 0.13));
      legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 2.0 + i * 2.2) * 0.04));
      torso.scale.y = 1 + Math.sin(t * 1.9) * 0.012;
      if (kind === 'long') {
        neck[0].rotation.z = Math.sin(t * 0.67) * 0.06 + 0.2 * k;
        neck[1].rotation.z = Math.sin(t * 0.67 + 0.6) * 0.05 + 0.12 * k;
        neck[2].rotation.z = Math.sin(t * 0.67 + 1.2) * 0.05 + 0.1 * k;
        skull.rotation.z = Math.sin(t * 0.9) * 0.06 - 0.3 * k + (k > 0 ? Math.sin(t * 15) * 0.05 : 0);
        if (leaf) {
          const v = reactAt < 0 ? 1 : (t - reactAt) / 1.7;
          leaf.visible = v >= 0 && v < 1;
          if (leaf.visible) {
            leaf.position.set(1.85 + Math.sin(v * 9) * 0.16, 3.85 - v * v * 3.6, Math.sin(v * 7) * 0.13);
            leaf.rotation.z = v * 6;
          }
        }
      } else if (kind === 'horn') {
        head.rotation.z = Math.sin(t * 1.21) * 0.05 - 0.13 * k;
        head.rotation.y = k > 0 ? Math.sin(t * 17) * 0.09 : Math.sin(t * 0.5) * 0.06;
        legs[1].rotation.z = k > 0 ? -Math.max(0, Math.sin(t * 9)) * 0.32 : 0;
      } else {
        head.rotation.y = Math.sin(t * 0.7) * 0.12;
        head.rotation.z = Math.sin(t * 1.1) * 0.03 + 0.26 * k;
        jaw.rotation.z = -(0.05 + 0.04 * Math.sin(t * 1.3)) - 0.5 * k;
        root.position.x = x + (k > 0 ? Math.sin(t * 38) * 0.018 : 0);
      }
    }
  };
  update.react = () => {
    reactAt = now();
  };
  update.kind = kind;
  return update;
}
