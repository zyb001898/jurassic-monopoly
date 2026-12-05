import * as T from '../dist/vendor/three.module.js';
import { addTrailLife } from './trail-life.js';
import { addSite } from './sites.js';
import { TILES, SEATS, LANDMARKS } from './park.js';
import { group, box, cyl, egg, rod, tree, rock, dinosaur, pawn, mat } from './sculpt.js';

const tagMarks = {
  start: '➜',
  bank: '¥',
  diner: '♨',
  cafe: '☕',
  hospital: '+',
  jail: '▦',
  stock: '↗',
  cable: '⇄',
  chance: '?',
  fate: '!',
  shop: '✧',
};
const INWARD = [
  [0, -1],
  [-1, 0],
  [0, 1],
  [1, 0],
];
// Screen-right on the default landscape camera; "along" follows the path in that direction.
const SCREEN_RIGHT = [Math.cos(-0.53), -Math.sin(-0.53)];
export function tileFrame(t) {
  const side = Math.floor(t.id / 9),
    vertical = side % 2 === 1,
    corner = t.id % 9 === 0,
    inward = INWARD[side],
    tangent = [-inward[1], inward[0]],
    sign = tangent[0] * SCREEN_RIGHT[0] + tangent[1] * SCREEN_RIGHT[1] >= 0 ? 1 : -1;
  return {
    side,
    vertical,
    corner,
    inward,
    tangent,
    along: [tangent[0] * sign, tangent[1] * sign],
    sx: corner ? 1.94 : vertical ? 1.62 : 2.08,
    sz: corner ? 1.65 : vertical ? 1.86 : 1.66,
  };
}
const STAMP_W = 2.0,
  STAMP_H = 1.5,
  STAMP_PX = 192;
function drawMark(ctx, tag, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = s * 0.15;
  ctx.lineCap = ctx.lineJoin = 'round';
  const h = s / 2;
  ctx.beginPath();
  if (tag === 'start') {
    ctx.moveTo(-h, 0);
    ctx.lineTo(h, 0);
    ctx.moveTo(h * 0.3, -h * 0.6);
    ctx.lineTo(h, 0);
    ctx.lineTo(h * 0.3, h * 0.6);
    ctx.stroke();
  } else if (tag === 'bank') {
    ctx.font = '900 ' + s * 1.15 + 'px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('¥', 0, 0);
  } else if (tag === 'diner') {
    ctx.arc(0, h * 0.1, h * 0.75, 0, Math.PI);
    ctx.closePath();
    ctx.stroke();
    ctx.moveTo(-h * 0.3, -h * 0.25);
    ctx.quadraticCurveTo(-h * 0.1, -h * 0.55, -h * 0.3, -h * 0.85);
    ctx.moveTo(h * 0.3, -h * 0.25);
    ctx.quadraticCurveTo(h * 0.5, -h * 0.55, h * 0.3, -h * 0.85);
    ctx.stroke();
  } else if (tag === 'cafe') {
    ctx.moveTo(-h * 0.6, -h * 0.35);
    ctx.lineTo(-h * 0.45, h * 0.6);
    ctx.lineTo(h * 0.35, h * 0.6);
    ctx.lineTo(h * 0.5, -h * 0.35);
    ctx.closePath();
    ctx.stroke();
    ctx.moveTo(h * 0.5, -h * 0.1);
    ctx.quadraticCurveTo(h * 0.95, 0, h * 0.42, h * 0.35);
    ctx.stroke();
  } else if (tag === 'hospital') {
    ctx.moveTo(0, -h * 0.8);
    ctx.lineTo(0, h * 0.8);
    ctx.moveTo(-h * 0.8, 0);
    ctx.lineTo(h * 0.8, 0);
    ctx.stroke();
  } else if (tag === 'jail') {
    for (const k of [-0.6, 0, 0.6]) {
      ctx.moveTo(k * h, -h * 0.8);
      ctx.lineTo(k * h, h * 0.8);
    }
    ctx.moveTo(-h * 0.9, -h * 0.8);
    ctx.lineTo(h * 0.9, -h * 0.8);
    ctx.moveTo(-h * 0.9, h * 0.8);
    ctx.lineTo(h * 0.9, h * 0.8);
    ctx.stroke();
  } else if (tag === 'stock') {
    ctx.moveTo(-h * 0.8, h * 0.6);
    ctx.lineTo(-h * 0.2, -h * 0.1);
    ctx.lineTo(h * 0.2, h * 0.3);
    ctx.lineTo(h * 0.8, -h * 0.6);
    ctx.moveTo(h * 0.35, -h * 0.6);
    ctx.lineTo(h * 0.8, -h * 0.6);
    ctx.lineTo(h * 0.8, -h * 0.15);
    ctx.stroke();
  } else if (tag === 'cable') {
    ctx.moveTo(-h, -h * 0.7);
    ctx.lineTo(h, -h * 0.7);
    ctx.moveTo(0, -h * 0.7);
    ctx.lineTo(0, -h * 0.2);
    ctx.stroke();
    ctx.strokeRect(-h * 0.55, -h * 0.2, h * 1.1, h * 0.95);
  } else if (tag === 'chance' || tag === 'fate') {
    ctx.font = '900 ' + s * 1.2 + 'px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag === 'chance' ? '?' : '!', 0, 0);
  } else if (tag === 'shop') {
    ctx.moveTo(0, -h);
    ctx.quadraticCurveTo(0, 0, h, 0);
    ctx.quadraticCurveTo(0, 0, 0, h);
    ctx.quadraticCurveTo(0, 0, -h, 0);
    ctx.quadraticCurveTo(0, 0, 0, -h);
    ctx.fill();
  }
  ctx.restore();
}
// The stamp faces the camera, so its text is stretched to counter the camera pitch.
function bakeStamp(entry, yaw) {
  const { canvas, t, texture } = entry,
    f = tileFrame(t),
    ctx = canvas.getContext('2d'),
    W = canvas.width,
    H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const c = Math.abs(Math.cos(yaw)),
    sn = Math.abs(Math.sin(yaw));
  const fit = (b) =>
    Math.min((f.sx / 2 - b * sn) / Math.max(c, 0.05), (f.sz / 2 - b * c) / Math.max(sn, 0.05));
  const lines = t.name.length > 5 ? [t.name.slice(0, 3), t.name.slice(3)] : [t.name];
  const b = lines.length > 1 ? 0.66 : 0.42,
    a = Math.max(0.3, fit(b)),
    left = W / 2 - a * STAMP_PX,
    top = H / 2 - b * STAMP_PX,
    band = 0.2 * STAMP_PX;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#2c4436';
  ctx.font = '800 36px system-ui';
  ctx.fillText(String(t.id + 1).padStart(2, '0'), left + 4, top + 22);
  if (tagMarks[t.tag]) drawMark(ctx, t.tag, left + 62, top + 22, 30, '#2c4436');
  const lineH = (2 * b * STAMP_PX - band) / lines.length,
    glyphH = lineH * 0.9,
    glyphW = Math.min(
      (2 * a * STAMP_PX * 0.86) / Math.max(...lines.map((l) => l.length)),
      glyphH * 0.85,
      124,
    );
  ctx.textAlign = 'center';
  lines.forEach((line, i) => {
    ctx.save();
    ctx.translate(W / 2, top + band + lineH * (i + 0.5));
    ctx.scale(1, glyphH / glyphW);
    ctx.font = '900 ' + glyphW + 'px "PingFang SC","Microsoft YaHei",system-ui';
    ctx.lineWidth = glyphW * 0.16;
    ctx.strokeStyle = 'rgba(255,250,230,0.9)';
    ctx.strokeText(line, 0, 0);
    ctx.fillStyle = '#22382c';
    ctx.fillText(line, 0, 0);
    ctx.restore();
  });
  texture.needsUpdate = true;
}
function tileStamp(parent, t, stamps) {
  const canvas = document.createElement('canvas');
  canvas.width = STAMP_W * STAMP_PX;
  canvas.height = STAMP_H * STAMP_PX;
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const stamp = new T.Mesh(
    new T.PlaneGeometry(STAMP_W, STAMP_H),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  stamp.name = 'tile-name';
  stamp.rotation.order = 'YXZ';
  stamp.rotation.x = -Math.PI / 2;
  stamp.position.set(t.x, 0.878, t.z);
  parent.add(stamp);
  const entry = { canvas, t, texture, mesh: stamp };
  bakeStamp(entry, -0.53);
  stamps.push(entry);
}
function eventMarker(parent, t) {
  const chance = t.tag === 'chance',
    color = chance ? '#ad6e23' : '#78465e';
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.beginPath();
  ctx.roundRect(10, 8, 108, 108, chance ? 50 : 22);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#fff2c6';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.font = 'bold 92px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff3ce';
  ctx.fillText(chance ? '?' : '!', 64, 62);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const side = Math.floor(t.id / 9),
    inside = [
      [0, -1],
      [-1, 0],
      [0, 1],
      [1, 0],
    ][side];
  // The canyon shares its inner shoulder with a cable tower.
  const shoulder = t.id === 11 ? -0.98 : 1.5,
    shift = t.id === 11 ? -0.5 : -0.4,
    tan = [-inside[1], inside[0]];
  const x = t.x + inside[0] * shoulder + tan[0] * shift,
    z = t.z + inside[1] * shoulder + tan[1] * shift;
  rod(parent, '#866c50', [x, 0.69, z], [x, 1.32, z], 0.05);
  const sign = new T.Sprite(
    new T.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false }),
  );
  sign.renderOrder = 2;
  sign.scale.set(0.92, 0.92, 1);
  sign.position.set(x, 1.42, z);
  parent.add(sign);
}
function label(
  parent,
  text,
  x,
  y,
  z,
  w,
  h,
  { color = '#34493b', bg = '#fff2d6', flat = false } = {},
) {
  const canvas = document.createElement('canvas');
  canvas.width = flat ? 128 : 384;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (bg) {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(4, 15, 376, 98, 30);
    ctx.fill();
  }
  ctx.font = 'bold ' + (flat ? 73 : text.length > 4 ? 49 : 72) + 'px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, canvas.width / 2, 66, canvas.width - 16);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  let m;
  if (flat) {
    m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    m.rotation.x = -Math.PI / 2;
  } else {
    m = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }));
    m.scale.set(w, h, 1);
  }
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
// Each level gets its own silhouette so ownership and progress read from afar.
const glass = new T.MeshStandardMaterial({
  color: '#bfe8e6',
  emissive: '#5fb9b4',
  emissiveIntensity: 0.35,
  roughness: 0.2,
  transparent: true,
  opacity: 0.85,
});
function estateModel(parent, level, color, habitat = null) {
  const g = group(parent);
  const pennant = (x, y, z, h, w = 0.2) => {
    rod(g, '#7a5a3c', [x, 0, z], [x, y + h, z], 0.022);
    box(g, color, x + w / 2, y + h - 0.07, z, w, 0.13, 0.02);
  };
  if (level === 1) {
    const tent = cyl(g, '#efe0b6', 0, 0.23, 0, 0, 0.32, 0.46, 4);
    tent.rotation.y = Math.PI / 4;
    cyl(g, color, 0, 0.42, 0, 0, 0.08, 0.1, 4).rotation.y = Math.PI / 4;
    box(g, '#7d5a3d', 0, 0.12, 0.2, 0.12, 0.2, 0.03);
    pennant(0.3, 0.1, 0.12, 0.5);
  } else if (level === 2) {
    box(g, '#c59d6d', 0, 0.04, 0, 0.92, 0.06, 0.4, true);
    for (const x of [-0.2, 0.2]) for (const z of [-0.14, 0.14]) rod(g, '#8d6a46', [x, 0.05, z], [x, 0.5, z], 0.025);
    const roof = cyl(g, color, 0, 0.6, 0, 0.02, 0.36, 0.24, 6);
    roof.rotation.y = 0.3;
    box(g, '#fff2d2', 0, 0.28, 0, 0.36, 0.04, 0.24);
    pennant(-0.42, 0.05, 0, 0.45, 0.16);
  } else if (level === 3) {
    box(g, '#f6deb0', 0, 0.22, 0, 0.56, 0.44, 0.42, true);
    box(g, '#efd29c', -0.04, 0.56, 0, 0.4, 0.26, 0.34, true);
    const roof = cyl(g, color, -0.04, 0.82, 0, 0, 0.34, 0.26, 4);
    roof.rotation.y = Math.PI / 4;
    for (const x of [-0.16, 0.12]) box(g, '#4f7c7c', x, 0.24, 0.215, 0.1, 0.12, 0.02);
    box(g, '#6f4c38', 0, 0.12, 0.215, 0.1, 0.2, 0.02);
    cyl(g, '#d2ac7a', 0.18, 0.86, -0.08, 0.04, 0.05, 0.2, 6);
  } else if (level === 4) {
    box(g, '#ebe3cf', 0, 0.18, 0, 0.62, 0.36, 0.44, true);
    box(g, color, 0, 0.38, 0, 0.64, 0.05, 0.46);
    egg(g, glass, -0.08, 0.42, 0, 0.24, 0.22, 0.2);
    rod(g, '#8a8f8a', [0.2, 0.36, -0.1], [0.24, 0.92, -0.12], 0.018);
    egg(g, color, 0.24, 0.94, -0.12, 0.05);
    for (let i = 0; i < 3; i++) box(g, '#7ab07a', -0.2 + i * 0.2, 0.06, 0.26, 0.12, 0.1, 0.08);
  } else if (habitat) {
    // Landmarks stand a size larger; the inner group keeps the build animation's scale free.
    const h = group(g);
    h.scale.setScalar(1.22);
    habitatLandmark(h, habitat, color);
  } else {
    for (const x of [-0.17, 0.17])
      for (const z of [-0.17, 0.17]) rod(g, '#8a6544', [x * 1.3, 0, z * 1.3], [x * 0.75, 0.95, z * 0.75], 0.03);
    rod(g, '#a07a52', [-0.2, 0.45, 0], [0.2, 0.45, 0], 0.02);
    box(g, '#c99f6c', 0, 0.98, 0, 0.42, 0.06, 0.42, true);
    box(g, '#f1e2bd', 0, 1.12, 0, 0.32, 0.22, 0.32, true);
    const roof = cyl(g, color, 0, 1.36, 0, 0, 0.32, 0.28, 4);
    roof.rotation.y = Math.PI / 4;
    rod(g, '#7a5a3c', [0, 1.4, 0], [0, 1.95, 0], 0.022);
    const flag = box(g, color, 0.17, 1.84, 0, 0.34, 0.2, 0.02);
    flag.name = 'estate-flag';
  }
  return g;
}
// Level 5 on the four habitats: a landmark that belongs to its dinosaur.
const HABITATS = { 1: 'long', 4: 'horn', 12: 'wing', 18: 'rex' };
function habitatLandmark(g, kind, color) {
  const wood = '#8a6544',
    plank = '#c99f6c',
    flag = (x, z, top) => {
      rod(g, '#7a5a3c', [x, top - 0.5, z], [x, top, z], 0.022);
      box(g, color, x + 0.17, top - 0.11, z, 0.34, 0.2, 0.02).name = 'estate-flag';
    };
  if (kind === 'long') {
    // Treetop lookout: a lodge in the canopy, reached by a ladder.
    rod(g, '#7b5a3e', [0, 0, 0], [0.02, 1.2, 0], 0.11, 0.08);
    for (const [x, y, z, r] of [[-0.22, 0.95, 0.05, 0.24], [0.22, 0.98, -0.04, 0.22], [0, 0.9, 0.2, 0.2], [0.02, 1.0, -0.2, 0.22]])
      egg(g, ['#4f8a58', '#5c9a5e', '#437f55', '#68a45f'][Math.round(r * 40) % 4], x, y, z, r, r * 0.75, r);
    cyl(g, plank, 0.02, 1.2, 0, 0.42, 0.42, 0.06, 12);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      rod(g, wood, [Math.cos(a) * 0.38, 1.22, Math.sin(a) * 0.38], [Math.cos(a) * 0.38, 1.36, Math.sin(a) * 0.38], 0.014);
    }
    box(g, '#f1e2bd', 0.02, 1.38, 0, 0.36, 0.28, 0.3, true);
    const roof = cyl(g, color, 0.02, 1.64, 0, 0, 0.3, 0.26, 6);
    roof.rotation.y = 0.5;
    for (const x of [0.3, 0.42]) rod(g, wood, [x, 0, 0.3], [x - 0.12, 1.2, 0.22], 0.014);
    for (let i = 1; i < 6; i++) rod(g, plank, [0.3 - i * 0.02, i * 0.2, 0.29], [0.42 - i * 0.02, i * 0.2, 0.29], 0.01);
    flag(-0.26, -0.1, 2.0);
  } else if (kind === 'horn') {
    // Grazing pavilion under a frill-shaped roof with three horns.
    box(g, plank, 0, 0.04, 0, 0.84, 0.06, 0.56, true);
    for (const x of [-0.32, 0.32]) for (const z of [-0.2, 0.2]) rod(g, wood, [x, 0.06, z], [x, 0.62, z], 0.03);
    const frill = cyl(g, color, 0, 0.82, -0.08, 0.5, 0.5, 0.06, 18);
    frill.rotation.x = -1.15;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.1 + (i / 6) * 0.8);
      egg(g, '#f3dfb4', Math.cos(a) * 0.5, 0.82 + Math.sin(a) * 0.21, -0.08 - Math.sin(a) * 0.45, 0.05);
    }
    box(g, color, 0, 0.64, 0.02, 0.76, 0.05, 0.5);
    for (const [x, y, z, len] of [[-0.18, 0.92, 0.18, 0.34], [0.18, 0.92, 0.18, 0.34], [0, 0.74, 0.28, 0.2]]) {
      const horn = cyl(g, '#f6ead0', x, y, z + len / 2, 0, 0.055, len, 10);
      horn.rotation.x = Math.PI / 2 - 0.35;
    }
    for (let i = 0; i < 3; i++) box(g, '#9fbf6a', -0.24 + i * 0.24, 0.12, 0.18, 0.16, 0.08, 0.1, true);
    flag(0.38, -0.26, 1.7);
  } else if (kind === 'wing') {
    // Perch tower: a nest on stilts with two sails spread like wings.
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.3;
      rod(g, wood, [Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32], [Math.cos(a) * 0.08, 1.45, Math.sin(a) * 0.08], 0.03);
    }
    for (const y of [0.5, 1.0]) cyl(g, plank, 0, y, 0, 0.27 - y * 0.12, 0.27 - y * 0.12, 0.04, 10);
    cyl(g, '#9a7448', 0, 1.5, 0, 0.3, 0.2, 0.14, 14);
    cyl(g, '#e9d7a8', 0, 1.56, 0, 0.24, 0.24, 0.03, 14);
    for (const [x, z] of [[-0.07, 0.03], [0.07, -0.02], [0, 0.09]]) egg(g, '#f6efe0', x, 1.62, z, 0.06, 0.075, 0.06);
    for (const side of [-1, 1]) {
      const sail = box(g, color, side * 0.4, 1.64, -0.04, 0.6, 0.03, 0.32);
      sail.rotation.z = side * 0.42;
      sail.rotation.y = side * 0.2;
      rod(g, wood, [side * 0.12, 1.5, -0.04], [side * 0.68, 1.84, -0.04], 0.014);
    }
    flag(0, 0, 2.15);
  } else {
    // Reinforced blind: stone keep, viewing slit and a log palisade.
    box(g, '#a9a395', 0, 0.26, -0.02, 0.62, 0.52, 0.48, true);
    box(g, '#bdb6a6', 0, 0.68, -0.02, 0.48, 0.32, 0.38, true);
    box(g, '#2f3a34', 0, 0.7, 0.175, 0.32, 0.06, 0.03);
    box(g, color, 0, 0.88, -0.02, 0.56, 0.08, 0.46, true);
    for (const x of [-0.2, 0, 0.2]) box(g, color, x, 0.97, 0.18, 0.1, 0.1, 0.08);
    for (const [x, z, s] of [[-0.24, 0.24, 0.1], [0.27, 0.22, 0.09], [0.3, -0.24, 0.1]]) rock(g, '#8f8a7e', x, 0.05, z, s, s * 0.7, s);
    for (let i = 0; i < 9; i++) {
      const x = -0.4 + i * 0.1;
      cyl(g, '#7a5638', x, 0.17, 0.36, 0.035, 0.035, 0.34, 6);
      cyl(g, '#7a5638', x, 0.38, 0.36, 0, 0.035, 0.08, 6);
    }
    flag(-0.22, -0.16, 1.55);
  }
}
function tagTexture(text, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fffaf0';
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(6, 6, 180, 60, 26);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#23382c';
  ctx.font = '800 40px "Avenir Next","Helvetica Neue",Arial,sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 96, 38, 168);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
// Short-lived particles: dust on landing, chips on building, confetti on laps and purchases.
const bitGeometry = new T.BoxGeometry(1, 1, 1);
function burst(world, list, x, y, z, colors, count = 12, power = 1) {
  for (let i = 0; i < count; i++) {
    const m = new T.Mesh(
      bitGeometry,
      new T.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true }),
    );
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4,
      s = 0.07 + Math.random() * 0.06;
    m.scale.setScalar(s * Math.min(1.4, power));
    m.position.set(x, y, z);
    m.userData = {
      v: new T.Vector3(Math.cos(a) * 1.6 * power, (2.2 + Math.random() * 2) * power, Math.sin(a) * 1.6 * power),
      born: performance.now(),
      life: 700 + Math.random() * 400,
      spin: Math.random() * 8,
    };
    world.add(m);
    list.push(m);
  }
}
// Batch the unmoving scenery so trees, buildings and rocks share draw calls.
function batch(groupRoot) {
  groupRoot.updateWorldMatrix(true, true);
  const sets = new Map(),
    inverse = groupRoot.matrixWorld.clone().invert();
  groupRoot.traverse((m) => {
    if (!m.isMesh || Array.isArray(m.material) || m.material.map) return;
    const key = [
      m.geometry.uuid,
      m.material.type,
      m.material.side,
      m.material.roughness,
      m.material.metalness,
    ].join('|');
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(m);
  });
  for (const list of sets.values()) {
    if (list.length < 2) continue;
    const first = list[0],
      material = first.material.clone();
    material.color.setHex(0xffffff);
    const inst = new T.InstancedMesh(first.geometry, material, list.length);
    list.forEach((m, i) => {
      inst.setColorAt(i, m.material.color);
      inst.setMatrixAt(i, new T.Matrix4().multiplyMatrices(inverse, m.matrixWorld));
      m.removeFromParent();
    });
    inst.castShadow = true;
    inst.receiveShadow = true;
    groupRoot.add(inst);
  }
}
function hill(p, x, z, r, h, c) {
  const mountain = cyl(p, c, x, 0.54 + h * 0.5, z, 0.23 * r, r, h, 8);
  mountain.rotation.y = 0.22;
  return mountain;
}
function stream(p) {
  const centers = [
    [-8.8, 2.7],
    [-7.3, 3.0],
    [-5.6, 2.7],
    [-3.8, 1.45],
    [-2.6, -0.52],
    [-0.72, -1.37],
    [1.65, -1.55],
    [3.14, -0.7],
    [4.15, 1.08],
    [6.22, 2.1],
    [8.9, 1.78],
  ];
  for (const [width, col, height] of [
    [1.02, '#dfce96', 0.602],
    [0.82, '#66b6b6', 0.626],
    [0.53, '#80c6be', 0.634],
  ]) {
    const vertices = [];
    const path = new T.CatmullRomCurve3(centers.map(([x, z]) => new T.Vector3(x, 0, z))).getPoints(
      60,
    );
    path.forEach(({ x, z }, i) => {
      const a = path[Math.max(0, i - 1)],
        b = path[Math.min(path.length - 1, i + 1)],
        angle = Math.atan2(b.z - a.z, b.x - a.x);
      const dx = -Math.sin(angle) * width,
        dz = Math.cos(angle) * width;
      vertices.push(x + dx, height, z + dz, x - dx, height, z - dz);
    });
    const indices = [];
    for (let i = 0; i < path.length - 1; i++) {
      const j = 2 * i;
      indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ color: col, side: T.DoubleSide }));
    mesh.receiveShadow = true;
    p.add(mesh);
  }
  for (let i = 0; i < centers.length; i++) {
    let [x, z] = centers[i];
    egg(p, '#c6e5d2', x, 0.65, z - 0.14, 0.28, 0.012, 0.035);
  }
}
function lodge(p, x, z, c, cafe = false) {
  const g = group(p, x, 0.62, z);
  box(g, '#d4b58b', 0, 0.1, 0, 1.7, 0.2, 1.36, true);
  box(g, '#f6deb0', 0, 0.62, 0, 1.38, 1.04, 1.05, true);
  for (const k of [-1, 1]) {
    box(g, '#487778', k * 0.4, 0.66, 0.55, 0.32, 0.4, 0.052, true);
    box(g, c, k * 0.7, 0.61, 0, 0.085, 1.02, 1.04);
  }
  box(g, '#704d3e', 0, 0.43, 0.557, 0.31, 0.66, 0.055, true);
  for (let i = -2; i <= 2; i++) {
    const aw = box(g, i % 2 === 0 ? c : '#fff0ca', i * 0.32, 0.99, 0.63, 0.32, 0.12, 0.43);
    aw.rotation.x = 0.15;
  }
  if (cafe) {
    cyl(g, '#fff2d2', 0, 1.39, 0, 0.41, 0.29, 0.52);
    cyl(g, '#6e4f3a', 0, 1.66, 0, 0.35, 0.35, 0.025);
    const tor = new T.Mesh(
      new T.TorusGeometry(0.15, 0.055, 8, 14),
      new T.MeshStandardMaterial({ color: '#ffebc0' }),
    );
    tor.position.set(0.39, 1.42, 0);
    g.add(tor);
  } else {
    for (const k of [-1, 1]) {
      const roof = box(g, c, 0, 1.28, k * 0.29, 1.62, 0.13, 0.74, true);
      roof.rotation.x = k * 0.42;
    }
    cyl(g, '#d2ac7a', 0.52, 1.54, -0.22, 0.13, 0.14, 0.4, 8);
  }
}
function cableRig(p, anims) {
  const a = [8.05, 3.16, 6.3],
    b = [-8.0, 3.28, -6.3];
  for (const [x, y, z] of [a, b]) {
    for (const k of [-1, 1])
      rod(p, '#986e4b', [x + k * 0.57, 0.59, z], [x + k * 0.34, y, z], 0.13, 0.095);
    box(p, '#e4b76f', x, y, z, 1.15, 0.18, 0.48, true);
    box(p, '#cc7651', x, y + 0.21, z, 1.38, 0.23, 0.91, true);
  }
  const curve = new T.QuadraticBezierCurve3(
    new T.Vector3(...a),
    new T.Vector3(0.1, 2.37, 0.1),
    new T.Vector3(...b),
  );
  const points = curve.getPoints(14);
  for (let i = 1; i < points.length; i++)
    rod(p, '#5a6554', points[i - 1].toArray(), points[i].toArray(), 0.029);
  const cars = [0, 0.5].map((o, i) => {
    const g = group(p.parent);
    rod(g, '#645e49', [0, 0, 0], [0, -0.58, 0], 0.035);
    box(g, i ? '#c4714d' : '#c09d41', 0, -0.89, 0, 0.66, 0.55, 0.54, true);
    box(g, '#a1d2cc', 0, -0.77, 0.01, 0.69, 0.22, 0.56, true);
    box(g, '#faf0d4', 0, -0.65, 0, 0.72, 0.1, 0.59, true);
    return g;
  });
  anims.push((t) =>
    cars.forEach((g, i) => {
      g.position.copy(curve.getPoint(0.5 + 0.46 * Math.sin(t * 0.26 + i * Math.PI)));
    }),
  );
}
function publicFacility(p, kind, x, z, angle) {
  const g = group(p, x, 0.64, z);
  g.rotation.y = angle;
  const palette = {
    bank: ['#e8d6ac', '#708878'],
    hospital: ['#f1e4c8', '#a85d43'],
    shop: ['#f1d8a7', '#518b7c'],
    jail: ['#c9b598', '#847363'],
    stock: ['#d2bd99', '#778b86'],
  };
  const [wall, roof] = palette[kind];
  box(g, '#c8b28e', 0, 0.09, 0, 1.56, 0.18, 1.14, true);
  box(g, wall, 0, 0.52, 0, 1.29, 0.82, 0.92, true);
  box(g, roof, 0, 1.01, 0, 1.56, 0.2, 1.14, true);
  if (kind === 'bank' || kind === 'stock') {
    const front = cyl(g, roof, 0, 1.17, 0, 0, 0.89, 0.4, 4);
    front.rotation.y = Math.PI / 4;
    for (const k of [-1, 0, 1]) cyl(g, '#fbefd1', k * 0.45, 0.5, 0.54, 0.065, 0.075, 0.71, 12);
    box(g, '#956e50', 0, 0.43, 0.47, 0.32, 0.56, 0.08);
  } else {
    box(g, '#5b726d', 0, 0.4, 0.48, 0.29, 0.57, 0.07);
    for (const k of [-1, 1]) box(g, '#94bdaf', k * 0.41, 0.61, 0.48, 0.24, 0.31, 0.06);
    if (kind === 'hospital') {
      box(g, '#fff0d3', 0, 0.85, 0.6, 0.55, 0.5, 0.085, true);
      box(g, '#ba5741', 0, 0.85, 0.66, 0.34, 0.1, 0.04);
      box(g, '#ba5741', 0, 0.85, 0.66, 0.1, 0.34, 0.04);
    }
    if (kind === 'shop')
      for (let i = -2; i <= 2; i++) {
        const aw = box(g, i % 2 ? '#f4dfa9' : roof, i * 0.3, 0.86, 0.61, 0.3, 0.1, 0.45);
        aw.rotation.x = 0.17;
      }
    if (kind === 'jail')
      for (const k of [-1, 1])
        for (let i = -1; i <= 1; i++)
          box(g, '#686d62', k * 0.41 + i * 0.085, 0.61, 0.53, 0.03, 0.34, 0.04);
  }
}
function fence(p, x, z, count, angle) {
  const g = group(p, x, 0.6, z);
  g.rotation.y = angle;
  for (let i = 0; i < count; i++) cyl(g, '#a58253', i * 0.54, 0.23, 0, 0.052, 0.065, 0.48, 9);
  for (const h of [0.17, 0.34])
    box(g, '#ccae76', (count - 1) * 0.27, h, 0, (count - 1) * 0.54, 0.059, 0.068);
}
function undergrowth(p) {
  const meadows = [
    [-5.4, 0.4, 2.0, 1.32, '#93af71'],
    [-1.18, 3.72, 2.43, 1.27, '#bcab74'],
    [2.15, -4.42, 2.53, 1.36, '#c49e78'],
    [6.4, -1.34, 1.36, 1.28, '#b6b29a'],
    [-6.2, -4.0, 2.0, 1.5, '#8da878'],
  ];
  for (const [x, z, rx, rz, c] of meadows) egg(p, c, x, 0.58, z, rx, 0.07, rz);
  const clumps = [
    [-6.5, 1.8],
    [-6.1, 2.0],
    [-4.9, 3.4],
    [-2.95, 2.2],
    [-1.65, 2.1],
    [2.7, 0.43],
    [5.0, 2.0],
    [6.3, 1.27],
    [7.45, 1.03],
    [-6.33, -4.2],
    [3.85, -3.85],
    [1.0, 4.35],
    [0.18, 3.95],
    [-6.85, 4.2],
  ];
  clumps.forEach(([x, z], i) => {
    for (let j = 0; j < 5; j++) {
      const a = j * 1.25 + i * 0.72;
      const stem = egg(
        p,
        ['#7d9a5c', '#759766', '#a5b969'][j % 3],
        x + Math.cos(a) * 0.12,
        0.75,
        z + Math.sin(a) * 0.12,
        0.063,
        0.25,
        0.092,
      );
      stem.rotation.z = -0.52 * Math.cos(a);
      stem.rotation.x = 0.52 * Math.sin(a);
    }
    if (i % 2 === 0)
      for (let j = 0; j < 3; j++)
        egg(p, '#f0c574', x + 0.14 * j, 0.83, z + 0.07 * Math.cos(j), 0.058, 0.075, 0.056);
  });
  fence(p, -7.0, 0.05, 5, 0.32);
  fence(p, -2.17, 4.82, 5, -0.1);
  fence(p, 1.51, -5.09, 4, 0.23);
  // Stepping stones link the exhibits to the footbridge.
  for (const [x, z, dx, dz, n] of [
    [-6.9, 5.15, 0.61, -0.18, 6],
    [-3.92, 2.51, 0.46, 0.18, 4],
    [1.49, 5.49, 0.46, -0.37, 7],
    [4.32, -1.84, 0.47, -0.18, 5],
  ]) {
    for (let i = 0; i < n; i++)
      egg(
        p,
        i % 2 ? '#cfbd90' : '#d9c59a',
        x + dx * i,
        0.652,
        z + dz * i,
        0.22,
        0.045,
        0.14,
      ).rotation.y = i * 0.72;
  }
}
function scenery(world, anims) {
  const p = group(world);
  box(p, '#946d49', 0, -0.55, 0, 22.67, 0.9, 18.74, true);
  box(p, '#bb9261', 0, -0.17, 0, 22.66, 0.44, 18.72, true);
  box(p, '#d4b78a', 0, 0.02, 0, 22.7, 0.23, 18.77, true);
  box(p, '#abbf84', 0, 0.29, 0, 22.5, 0.48, 18.55, true);
  box(p, '#9cb677', 0, 0.46, 0, 17.8, 0.28, 13.55, true);
  undergrowth(p);
  stream(p);
  const flora = [
    [-7, -3.4, 1.35],
    [-6, -4.5, 1.18],
    [-7.6, -5, 1.6],
    [-5.6, 3.75, 1.12],
    [-6.75, 3.67, 1.2],
    [-3.9, 5.3, 0.97],
    [1.5, 4.55, 1.05],
    [0.4, 5.5, 0.83],
    [6.9, -3.2, 1.3],
    [7.65, -4.0, 1.4],
    [6.0, -5.5, 0.89],
    [-1.3, -5.2, 1.15],
    [-2.9, -4.7, 1.29],
    [6, 3.75, 0.92],
    [-7, 0.95, 0.77],
    [7.8, -0.93, 0.84],
    [4.7, 4.9, 0.73],
  ];
  flora.forEach(([x, z, s], i) => tree(p, x, z, s, i % 3));
  hill(p, 4.45, -4.39, 2.0, 2.18, '#a38a70');
  hill(p, 4.45, -4.39, 0.97, 2.68, '#846e5c');
  const summit = cyl(p, '#b85f3e', 4.45, 3.01, -4.39, 0.42, 0.69, 0.42, 8);
  summit.rotation.y = 0.22;
  cyl(p, '#713f31', 4.45, 3.226, -4.39, 0.32, 0.33, 0.022, 8);
  hill(p, 6.9, -1.95, 1.5, 1.43, '#afab8d');
  hill(p, 6.12, -1.08, 0.99, 1.24, '#a4997e');
  for (let i = 0; i < 36; i++) {
    const x = Math.sin(i * 17.13) * 7.8,
      z = Math.sin(i * 43.81) * 5.7;
    if (Math.abs(z) < 2) continue;
    const size = 0.12 + (i % 4) * 0.07;
    rock(
      p,
      ['#aca385', '#d1b387', '#9b9e83'][i % 3],
      x,
      0.6 + size * 0.27,
      z,
      size * 1.3,
      size,
      size,
    );
    if (i % 3 === 0) egg(p, '#eac765', x + 0.16, 0.72, z, 0.09, 0.125, 0.09);
  }
  // A plank footbridge over the river.
  for (let i = 0; i < 7; i++)
    box(p, '#c59d6d', -3.88, 0.82, 0.52 + i * 0.24, 1.22, 0.13, 0.2, true);
  for (const k of [-1, 1]) {
    rod(p, '#99794e', [-3.88 + k * 0.62, 0.96, 0.43], [-3.88 + k * 0.62, 1.02, 2.09], 0.041);
    for (const z of [0.46, 1.98]) cyl(p, '#94734c', -3.88 + k * 0.6, 0.83, z, 0.06, 0.07, 0.57);
  }
  lodge(p, 1.25, 6.07, '#be6948');
  lodge(p, 3.07, -6.21, '#589391', true);
  publicFacility(p, 'bank', 5.5, 6.5, -0.1);
  publicFacility(p, 'hospital', 8.32, -3.64, -1.28);
  publicFacility(p, 'shop', -5.4, -6.29, 0);
  publicFacility(p, 'jail', -8.24, -2.56, 0.72);
  publicFacility(p, 'stock', -8.0, 3.94, 0.75);
  const gate = group(p, -8.3, 0.57, 5.9);
  for (const k of [-1, 1]) {
    box(gate, '#b39264', k * 0.77, 0.78, 0, 0.24, 1.56, 0.36, true);
    cyl(gate, '#dec494', k * 0.77, 0.14, 0, 0.24, 0.28, 0.22);
  }
  box(gate, '#597754', 0, 1.48, 0, 2.08, 0.48, 0.46, true);
  label(gate, '入 口', 0, 2.0, 0, 1.48, 0.48);
  const animDinos = [
    ['long', -5.35, 1.05, -0.4, 1.13],
    ['horn', -0.9, 3.48, -0.35, 0.97],
    ['wing', 6.5, -1.92, -0.65, 0.95],
    ['rex', 2.38, -3.6, -0.42, 1.01],
  ];
  for (const args of animDinos) anims.push(dinosaur(world, ...args));
  // Young animals and a second flyer fill the park; they never react to landings.
  for (const args of [
    ['long', -2.75, 2.15, 0.5, 0.5],
    ['horn', 0.55, 4.55, -2.6, 0.46],
    ['horn', -1.95, 4.95, 0.9, 0.4],
    ['rex', 0.05, -4.35, 2.4, 0.46],
    ['wing', -3.2, -2.4, 1.2, 0.72],
  ]) {
    const extra = dinosaur(world, ...args);
    extra.kind = null;
    anims.push(extra);
  }
  cableRig(p, anims);
  // Region numbers and pictograms are stamped into actual, raised tiles.
  const hit = [],
    stamps = [],
    closeDetails = group(world);
  closeDetails.name = 'near-trail-life';
  // Picking volumes link the miniature exhibits to the same deed as their space.
  const pickMaterial = new T.MeshBasicMaterial({ visible: false });
  function pick(id, x, z, w, h, d, y = 0.62) {
    const volume = new T.Mesh(new T.BoxGeometry(w, h, d), pickMaterial);
    volume.position.set(x, y + h / 2, z);
    volume.userData.tile = id;
    world.add(volume);
    hit.push(volume);
  }
  for (const [id, x, z, w, h, d] of [
    [0, -8.3, 5.9, 1.85, 1.7, 0.5],
    [1, -5.35, 1.05, 2.9, 3.25, 1.2],
    [4, -0.9, 3.48, 2.3, 1.85, 1.2],
    [5, 1.25, 6.07, 1.75, 1.7, 1.4],
    [7, 5.5, 6.5, 1.6, 1.29, 1.2],
    [9, 8.05, 6.3, 1.4, 2.7, 1.1],
    [15, 8.32, -3.64, 1.5, 1.2, 1.3],
    [18, 2.38, -3.6, 3, 2.15, 1.3],
    [21, 3.07, -6.21, 1.66, 1.78, 1.4],
    [25, -5.4, -6.29, 1.5, 1.24, 1.2],
    [27, -8, -6.3, 1.5, 2.76, 1.1],
    [30, -8.24, -2.56, 1.5, 1.24, 1.2],
    [33, -8, 3.94, 1.5, 1.5, 1.2],
  ])
    pick(id, x, z, w, h, d);
  pick(12, 6.5, -1.92, 2.6, 1, 3.7, 3.8);
  for (const t of TILES) {
    const side = Math.floor(t.id / 9),
      vertical = side % 2 === 1,
      corner = t.id % 9 === 0;
    const w = corner ? 1.94 : vertical ? 1.86 : 2.08,
      d = corner ? 1.65 : vertical ? 1.62 : 1.66;
    const top =
      t.tag === 'start'
        ? '#6ca88b'
        : t.meal
          ? '#e5b28a'
          : t.tag === 'chance'
            ? '#f2c057'
            : t.tag === 'fate'
              ? '#c593a8'
              : t.kind !== 'property'
                ? '#a5c8bb'
                : t.color;
    box(p, '#d8c6a1', t.x, 0.6, t.z, w, 0.24, d, true);
    const tile = box(world, top, t.x, 0.77, t.z, w - 0.075, 0.18, d - 0.07, true);
    tile.userData.tile = t.id;
    hit.push(tile);
    tileStamp(p, t, stamps);
    if (t.kind === 'event') {
      eventMarker(p, t);
    }
    addTrailLife(closeDetails, t);
    const exhibit = addSite(p, t);
    if (exhibit) pick(t.id, exhibit.x, exhibit.z, 1.4, 0.92, 0.94);
  }
  batch(p);
  batch(closeDetails);
  return { hit, stamps };
}
// Keeps the same surface when WebGL drops out: a notice first, the flat board as a last resort.
export function createBoard(host, onSelect, info = {}) {
  const notice = document.createElement('div');
  notice.className = 'scene-notice';
  notice.hidden = true;
  notice.textContent = '立体画面暂时丢失，正在尝试恢复…';
  host.append(notice);
  let lostTimer = 0,
    lastState,
    selectedTile;
  let impl = webglBoard(host, onSelect, {
    info,
    lost() {
      notice.hidden = false;
      clearTimeout(lostTimer);
      lostTimer = setTimeout(() => {
        if (!impl.lost?.()) return;
        impl.dispose();
        impl = flatBoard(host, onSelect);
        if (lastState) impl.sync(lastState);
        impl.select(selectedTile);
        notice.textContent = '已切换到平面棋盘。';
        setTimeout(() => (notice.hidden = true), 2600);
      }, 3500);
    },
    restored() {
      clearTimeout(lostTimer);
      notice.hidden = true;
    },
  });
  return {
    sync(state, stepMs) {
      lastState = state;
      impl.sync(state, stepMs);
    },
    select(id, center = true) {
      selectedTile = id;
      impl.select(id, center);
    },
    track: (id) => impl.track?.(id),
    release: (ms) => impl.release?.(ms),
    project: (tile, player) => impl.project?.(tile, player) || null,
    zoom: (k) => impl.zoom(k),
    home: () => impl.home(),
    labels: () => impl.labels(),
    pause: (v) => impl.pause(v),
    intro: () => impl.intro?.(),
    lost: () => !!impl.lost && impl.lost(),
  };
}
function webglBoard(host, onSelect, hooks = {}) {
  let renderer;
  try {
    renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return flatBoard(host, onSelect);
  }
  const world = new T.Scene();
  renderer.setClearColor(0xe5e9d6, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-label', '可旋转的三维侏罗纪园区棋盘');
  host.append(renderer.domElement);
  const cam = new T.OrthographicCamera(-18, 18, 13, -13, 0.1, 150);
  world.add(new T.HemisphereLight(0xfff5d7, 0xc2c4ab, 2));
  const light = new T.DirectionalLight(0xffebc6, 2.3);
  light.position.set(-12, 24, 13);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -19, right: 19, top: 18, bottom: -18, far: 75 });
  light.shadow.normalBias = 0.034;
  world.add(light);
  const ground = new T.Mesh(new T.PlaneGeometry(180, 180), new T.ShadowMaterial({ opacity: 0.16 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.03;
  ground.receiveShadow = true;
  world.add(ground);
  const anims = [],
    sceneryParts = scenery(world, anims),
    hit = sceneryParts.hit,
    stamps = sceneryParts.stamps,
    pawns = [],
    flags = new Map(),
    info = hooks.info || {},
    particles = [],
    rising = [],
    crowds = new Map();
  let prevEstate = new Map(),
    lastLaps = [],
    links = null,
    linkKey = '';
  const glowMesh = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }),
  );
  glowMesh.rotation.x = -Math.PI / 2;
  glowMesh.visible = false;
  world.add(glowMesh);
  const ring = new T.Mesh(
    new T.TorusGeometry(0.73, 0.05, 8, 38),
    new T.MeshBasicMaterial({ color: 0xffffda }),
  );
  ring.rotation.x = -Math.PI / 2;
  world.add(ring);
  ring.visible = false;
  // Dining and bank names are already stamped on their spaces, so only habitats get signs.
  const landmarkLabels = [];
  for (const [id, x, y, z] of [
    [1, -5.4, 3.9, 0.9],
    [4, -0.8, 2.8, 3.6],
    [12, 6.5, 5.2, -1.9],
    [18, 2.0, 3.25, -3.8],
  ])
    landmarkLabels.push(label(world, LANDMARKS[id][0], x, y, z, 1.85, 0.6));
  const nearDetails = world.getObjectByName('near-trail-life');
  let focused = null;
  const tileNames = world.getObjectsByProperty('name', 'tile-name');
  const dinos = {};
  for (const fn of anims) if (fn.kind) dinos[fn.kind] = fn;
  const beacon = new T.Mesh(
    new T.ConeGeometry(0.3, 0.62, 4),
    new T.MeshBasicMaterial({ color: 0xffffff }),
  );
  beacon.rotation.x = Math.PI;
  beacon.visible = false;
  world.add(beacon);
  const DEFAULT_ZOOM = 1.16;
  let portraitLayout,
    yaw = -0.53,
    zoom = DEFAULT_ZOOM,
    introScale = 1,
    introAt = 0,
    initial = true,
    state = null,
    lastCue = null,
    until = 0,
    labels = true,
    active = true,
    lastPos = [],
    followTarget = null,
    followMix = 0,
    releaseAt = 0;
  const followPos = new T.Vector2();

  const closeup = new T.Scene(),
    portraitCamera = new T.OrthographicCamera(-1.13, 1.13, 1.46, -1.46, 0.05, 30),
    portraits = new Map();
  closeup.add(new T.HemisphereLight(0xfff4d9, 0xc4c7ad, 2.3));
  const keyLight = new T.DirectionalLight(0xffe6bb, 2.0);
  keyLight.position.set(-3, 6, 4);
  closeup.add(keyLight);
  portraitCamera.position.set(1.4, 1.65, 5.2);
  portraitCamera.lookAt(0, 0.89, 0);
  const spotlight = document.createElement('button');
  spotlight.className = 'spotlight';
  spotlight.hidden = true;
  spotlight.title = '收起技能特写';
  host.parentElement.append(spotlight);
  spotlight.onclick = () => {
    until = 0;
    spotlight.hidden = true;
  };
  let featured = null;
  const moves = {
    laugh: '捧腹大笑',
    guard: '举盾免罚',
    blade: '举刀夺牌',
    bowl: '敲盆收米',
    chirp: '奖励骰',
  };
  function startCloseup(p, kind) {
    if (!moves[kind]) {
      featured = null;
      spotlight.hidden = true;
      return;
    }
    if (!portraits.has(p.character))
      portraits.set(p.character, pawn(closeup, p.character, SEATS[p.id]));
    featured = portraits.get(p.character);
    for (const entry of portraits.values()) entry.g.visible = entry === featured;
    spotlight.textContent = moves[kind] + '  ×';
    spotlight.hidden = false;
    const aspect = spotlight.offsetWidth / Math.max(1, spotlight.offsetHeight);
    portraitCamera.left = -1.5 * aspect;
    portraitCamera.right = 1.5 * aspect;
    portraitCamera.updateProjectionMatrix();
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (w < 1 || h < 1) return;
    const aspect = w / h,
      portrait = aspect < 0.88;
    if (portrait !== portraitLayout) {
      portraitLayout = portrait;
      yaw = portrait ? -1.62 : -0.53;
      stamps.forEach((entry) => bakeStamp(entry, yaw));
    }
    const ratio = renderer.getPixelRatio();
    if (
      renderer.domElement.width !== Math.floor(w * ratio) ||
      renderer.domElement.height !== Math.floor(h * ratio)
    )
      renderer.setSize(w, h, false);
    const across = Math.abs(Math.cos(yaw)) * 11.4 + Math.abs(Math.sin(yaw)) * 9.4;
    const half =
      Math.max(portrait ? 13.2 : 10.8, (across + 1.25) / aspect) /
      (zoom * introScale * (1 + 0.2 * followMix));
    tileNames.forEach((m) => {
      m.rotation.y = yaw;
    });
    cam.left = (-half * w) / h;
    cam.right = -cam.left;
    cam.top = half;
    cam.bottom = -half;
    cam.updateProjectionMatrix();
    const weight = Math.max(0, Math.min(0.9, (zoom - DEFAULT_ZOOM) * 0.9));
    const at = TILES[focused];
    const x = (at?.x || 0) * weight * (1 - followMix) + followPos.x * 0.55 * followMix,
      z = (at?.z || 0) * weight * (1 - followMix) + followPos.y * 0.55 * followMix;
    cam.position.set(x + Math.sin(yaw) * 33, portrait ? 56 : 26, z + Math.cos(yaw) * 33);
    cam.lookAt(x, 0.6, z);
    nearDetails.visible = zoom * (1 + 0.2 * followMix) >= DEFAULT_ZOOM * 1.1;
    host.dataset.detail = nearDetails.visible ? 'near' : 'overview';
  }
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(host);
  resize();
  function select(id, center = true) {
    if (center) focused = id;
    if (zoom > 1.05 || introScale !== 1) resize();
    ring.visible = Number.isInteger(id);
    if (ring.visible) ring.position.set(TILES[id].x, 0.91, TILES[id].z);
  }
  // Pawns stand on the far half of a space so its name stays readable in front of them.
  function standOff(base) {
    return new T.Vector3(base.x - Math.sin(yaw) * 0.36, base.y, base.z - Math.cos(yaw) * 0.36);
  }
  // Plots that share a zone bonus (same owner, same zone, residence) are stitched together by a dashed trail
  // on the park ground just inside the track, following the track round corners.
  function linkPoint(id) {
    const t = TILES[id],
      f = tileFrame(t),
      d = [...f.inward];
    if (f.corner && id) {
      const prev = INWARD[(f.side + 3) % 4];
      d[0] += prev[0];
      d[1] += prev[1];
    }
    return new T.Vector3(t.x + d[0] * 1.06, 0.64, t.z + d[1] * 1.06);
  }
  function drawLinks(s) {
    const runs = [];
    for (const zone of new Set(TILES.map((t) => t.group))) {
      const byOwner = new Map();
      for (const t of TILES)
        if (t.group === zone && t.kind === 'property' && !t.meal && (s.ownership[t.id]?.buildingType || 'residence') === 'residence' && s.ownership[t.id]) {
          const who = s.ownership[t.id].player;
          if (!byOwner.has(who)) byOwner.set(who, []);
          byOwner.get(who).push(t.id);
        }
      for (const [who, ids] of byOwner)
        for (let i = 1; i < ids.length; i++) runs.push([who, ids[i - 1], ids[i]]);
    }
    const key = runs.join(';');
    if (key === linkKey) return;
    linkKey = key;
    links?.removeFromParent();
    links = group(world);
    for (const [who, a, b] of runs) {
      const pts = [];
      for (let id = a; id <= b; id++) pts.push(linkPoint(id));
      for (let i = 1; i < pts.length; i++) {
        const from = pts[i - 1],
          to = pts[i],
          span = from.distanceTo(to),
          n = Math.max(1, Math.round(span / 0.3));
        for (let k = 0; k < n; k++) {
          const p = from.clone().lerp(to, (k + 0.5) / n),
            angle = Math.atan2(to.x - from.x, to.z - from.z);
          box(links, '#fff6d8', p.x, p.y, p.z, 0.15, 0.03, 0.22).rotation.y = angle;
          box(links, SEATS[who], p.x, p.y + 0.02, p.z, 0.09, 0.03, 0.16).rotation.y = angle;
        }
      }
    }
  }
  function sync(s, stepMs = 430) {
    const fresh = state !== s;
    if (fresh) {
      prevEstate = new Map();
      lastLaps = [];
      initial = true;
      lastCue = s.cue?.id ?? null;
      until = 0;
      featured = null;
      spotlight.hidden = true;
    }
    state = s;
    if (pawns.map((q) => q.id).join(',') !== s.players.map((p) => p.character).join(',')) {
      for (const q of pawns) q.g.removeFromParent();
      pawns.length = 0;
      for (const p of s.players) {
        const q = pawn(world, p.character, SEATS[p.id]);
        q.id = p.character;
        q.g.scale.setScalar(0.78);
        pawns.push(q);
      }
      initial = true;
    }
    for (const p of s.players) {
      const q = pawns[p.id],
        t = TILES[p.pos],
        same = s.players.filter((o) => o.alive && o.pos === p.pos),
        idx = same.findIndex((o) => o.id === p.id),
        a = (idx * Math.PI * 2) / Math.max(1, same.length);
      const r = same.length <= 1 ? 0 : same.length <= 3 ? 0.3 : 0.4;
      const adjacent = Math.abs(p.pos - q.tile) === 1 || Math.abs(p.pos - q.tile) === 35;
      if (!initial && adjacent && ['moving', 'rice'].includes(s.phase) && p.id === s.current) {
        q.hop = {
          from: q.g.position.clone(),
          at: performance.now(),
          ms: Math.max(120, stepMs * 0.77),
        };
      } else if (initial || p.pos !== q.tile) q.hop = null;
      q.tile = p.pos;
      q.base = new T.Vector3(t.x + Math.cos(a) * r, 0.88, t.z + Math.sin(a) * r);
      q.target = standOff(q.base);
      q.g.visible = p.alive;
      if (initial || q.g.position.distanceTo(q.target) > 5) q.g.position.copy(q.target);
    }
    initial = false;
    // A pawn that has just landed on a habitat wakes its dinosaur.
    if (!['moving', 'rice', 'departure'].includes(s.phase))
      s.players.forEach((p, i) => {
        if (p.alive && lastPos[i] !== undefined && lastPos[i] !== p.pos) {
          const kind = HABITATS[p.pos];
          if (kind && dinos[kind]) dinos[kind].react();
        }
        lastPos[i] = p.pos;
      });
    const now = performance.now();
    for (const [key, val] of flags) {
      const o = s.ownership[key];
      if (!o || val.owner !== o.player || val.level !== o.level || val.rent !== info.rentLabel?.(+key)) {
        val.group.removeFromParent();
        val.tag?.material.map.dispose();
        flags.delete(key);
      }
    }
    for (const [key, o] of Object.entries(s.ownership)) {
      if (flags.has(key)) continue;
      const t = TILES[key],
        f = tileFrame(t),
        g = group(world, t.x, 0, t.z),
        c = SEATS[o.player],
        half = (f.vertical ? f.sz : f.sx) / 2,
        ix = f.inward[0] * 0.69,
        iz = f.inward[1] * 0.69;
      // Owner ribbon on the inner edge, level pips on top of it.
      box(g, c, ix, 0.885, iz, f.vertical ? 0.26 : f.sx - 0.14, 0.05, f.vertical ? f.sz - 0.14 : 0.26, true);
      for (let i = 0; i < Math.min(o.level, 5); i++) {
        const d = -half + 0.26 + i * 0.2;
        box(g, '#fff6d8', ix + f.along[0] * d, 0.92, iz + f.along[1] * d, 0.12, 0.03, 0.12, true);
      }
      const fx = ix - f.along[0] * (half - 0.12),
        fz = iz - f.along[1] * (half - 0.12),
        pole = group(g, fx, 0, fz);
      rod(pole, '#876b4c', [0, 0.9, 0], [0, 1.6, 0], 0.04);
      box(pole, c, f.along[0] * 0.17, 1.46, f.along[1] * 0.17, f.vertical ? 0.05 : 0.32, 0.21, f.vertical ? 0.32 : 0.05);
      let building = null;
      if (o.level) {
        building = estateModel(g, Math.min(o.level, 5), c, HABITATS[key]);
        building.position.set(
          f.along[0] * (half - 0.46) + f.inward[0] * 0.28,
          0.88,
          f.along[1] * (half - 0.46) + f.inward[1] * 0.28,
        );
        building.rotation.y = Math.atan2(-f.inward[0], -f.inward[1]);
      }
      const rent = info.rentLabel?.(+key);
      let tag = null;
      if (rent) {
        tag = new T.Sprite(
          new T.SpriteMaterial({ map: tagTexture(rent, c), transparent: true, depthWrite: false }),
        );
        tag.scale.set(0.66, 0.25, 1);
        tag.position.set(ix + f.inward[0] * 0.05, 1.12, iz + f.inward[1] * 0.05);
        tag.renderOrder = 1;
        tag.visible = labels;
        g.add(tag);
      }
      const prev = prevEstate.get(key),
        kind = fresh ? null : !prev || prev.owner !== o.player ? 'buy' : o.level > prev.level ? 'build' : null;
      if (kind === 'buy') rising.push({ obj: pole, at: now, ms: 650, kind, x: t.x, z: t.z, color: c });
      if (kind === 'build' && building)
        rising.push({ obj: building, at: now, ms: 750, kind, x: t.x + building.position.x, z: t.z + building.position.z, color: c });
      flags.set(key, { group: g, owner: o.player, level: o.level, rent, tag });
    }
    drawLinks(s);
    prevEstate = new Map(Object.entries(s.ownership).map(([k, o]) => [k, { owner: o.player, level: o.level }]));
    // Lap confetti over the park gate.
    s.players.forEach((p, i) => {
      if (!fresh && lastLaps[i] !== undefined && p.laps > lastLaps[i])
        burst(world, particles, -8.3, 2.4, 5.9, ['#f4c34f', SEATS[i], '#fff3cf', '#e6765a'], 26, 1.25);
      lastLaps[i] = p.laps;
    });
    // Diners queue outside the restaurant and cafe, one figure per visit (up to five).
    for (const [id, x, z] of [[5, 1.25, 6.07], [21, 3.07, -6.21]]) {
      const n = Math.min(5, s.diners?.[id] || 0);
      if (crowds.get(id)?.n === n) continue;
      crowds.get(id)?.g.removeFromParent();
      const g = group(world, x, 0.62, z + 0.95);
      for (let i = 0; i < n; i++) {
        const shirt = ['#e07b54', '#5f9fb8', '#f0c35a', '#8bb26b', '#c784a6'][i];
        const px = -0.72 + i * 0.36;
        cyl(g, shirt, px, 0.16, (i % 2) * 0.12, 0.07, 0.1, 0.26, 8);
        egg(g, '#f6d2a6', px, 0.37, (i % 2) * 0.12, 0.08);
      }
      crowds.set(id, { g, n });
    }
    if (s.cue && s.cue.id !== lastCue) {
      lastCue = s.cue.id;
      until = performance.now() + 2500;
      startCloseup(s.players[s.cue.player], s.cue.kind);
    }
  }
  let pointer = null;
  const ray = new T.Raycaster();
  const canvas = renderer.domElement;
  const tooltip = document.createElement('div');
  tooltip.className = 'hover-name';
  tooltip.hidden = true;
  host.append(tooltip);
  function pickAt(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - ((e.clientY - r.top) / r.height) * 2,
      ),
      cam,
    );
    return ray.intersectObjects(hit, false)[0]?.object.userData.tile;
  }
  function hover(e) {
    const id = pickAt(e);
    tooltip.hidden = id === undefined;
    if (tooltip.hidden) return;
    const r = host.getBoundingClientRect();
    if (info.tip) tooltip.innerHTML = info.tip(id);
    else tooltip.textContent = TILES[id].name;
    tooltip.style.left =
      Math.min(r.width - tooltip.offsetWidth - 5, e.clientX - r.left + 12) + 'px';
    tooltip.style.top = Math.max(4, e.clientY - r.top - 30) + 'px';
  }
  canvas.onpointerleave = () => {
    tooltip.hidden = true;
  };
  const touches = new Map();
  let pinch = null;
  const spread = () => {
    const [a, b] = [...touches.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  canvas.onpointerdown = (e) => {
    tooltip.hidden = true;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    if (touches.size === 2) {
      pinch = { d: spread(), zoom };
      pointer = null;
    } else if (touches.size === 1)
      pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, start: yaw, drag: false };
  };
  canvas.onpointermove = (e) => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && touches.size === 2) {
      zoom = Math.min(2.35, Math.max(0.76, (pinch.zoom * spread()) / pinch.d));
      resize();
      return;
    }
    if (!pointer) {
      if (e.pointerType === 'mouse') hover(e);
      return;
    }
    if (e.pointerId !== pointer.id) return;
    const dx = e.clientX - pointer.x;
    if (Math.abs(dx) > 5) pointer.drag = true;
    if (pointer.drag) {
      yaw = pointer.start - dx * 0.009;
      resize();
    }
  };
  canvas.onpointerup = (e) => {
    touches.delete(e.pointerId);
    if (touches.size < 2) pinch = null;
    if (!pointer || e.pointerId !== pointer.id) return;
    if (!pointer.drag) {
      const id = pickAt(e);
      if (id !== undefined) onSelect(id);
    }
    pointer = null;
  };
  canvas.onpointercancel = (e) => {
    touches.delete(e.pointerId);
    pinch = null;
    pointer = null;
  };
  function adjust(k) {
    zoom = Math.min(2.35, Math.max(0.76, zoom * k));
    resize();
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const id = pickAt(e);
      if (id !== undefined) focused = id;
      adjust(Math.exp(-e.deltaY * 0.001));
    },
    { passive: false },
  );
  let contextLost = false,
    disposed = false;
  const onLost = (e) => {
    e.preventDefault();
    contextLost = true;
    hooks.lost?.();
  };
  const onRestored = () => {
    contextLost = false;
    hooks.restored?.();
    resize();
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let prev = 0,
    lastShadow = 0,
    slowFrames = 0;
  let frameId;
  function frame(now) {
    frameId = requestAnimationFrame(frame);
    if (contextLost || !active || document.hidden || now - prev < (reduced ? 90 : 32)) return;
    if (prev && now - prev > 115) slowFrames++;
    else slowFrames = 0;
    if (slowFrames >= 4 && renderer.getPixelRatio() > 0.86) {
      renderer.setPixelRatio(Math.max(0.85, renderer.getPixelRatio() * 0.8));
      slowFrames = 0;
    }
    if (now - lastShadow > 110) {
      renderer.shadowMap.needsUpdate = true;
      lastShadow = now;
    }
    prev = now;
    if (introScale !== 1) {
      const u = Math.min(1, (now - introAt) / 900);
      introScale = u >= 1 ? 1 : 0.84 + 0.16 * (1 - Math.pow(1 - u, 3));
      resize();
    }
    const time = reduced ? 0 : now * 0.001;
    anims.forEach((f) => f(time));
    pawns.forEach((q, i) => {
      if (!q.target) return;
      if (q.base) q.target = standOff(q.base);
      const moving = q.g.position.distanceTo(q.target) > 0.035;
      if (q.hop && !reduced) {
        const u = Math.min(1, Math.max(0, (now - q.hop.at) / q.hop.ms));
        q.g.position.lerpVectors(q.hop.from, q.target, u * u * (3 - 2 * u));
        q.g.position.y += Math.sin(Math.PI * u) * 0.58;
        if (u >= 1) {
          q.hop = null;
          burst(world, particles, q.target.x, 0.95, q.target.z, ['#d9c39b', '#c4ab82', '#efe2c4'], 7, 0.42);
        }
      } else q.g.position.lerp(q.target, reduced ? 1 : 0.35);
      q.g.rotation.y = yaw + 0.12;
      q.pose(
        time + i * 0.05,
        moving,
        state?.cue?.player === i && now < until ? state.cue.kind : null,
      );
    });
    const cur = state && state.phase !== 'finished' ? state.players[state.current] : null;
    const lead = cur && cur.alive ? pawns[cur.id] : null;
    glowMesh.visible = !!lead;
    if (lead) {
      const t = TILES[cur.pos],
        f = tileFrame(t);
      glowMesh.position.set(t.x, 0.872, t.z);
      glowMesh.scale.set(f.corner ? 1.94 : f.vertical ? 1.86 : 2.08, f.corner ? 1.65 : f.vertical ? 1.62 : 1.66, 1);
      glowMesh.material.color.set(SEATS[cur.id]);
      glowMesh.material.opacity = 0.28 + 0.16 * Math.sin(time * 4);
    }
    // Particles fall under gravity and fade.
    for (let i = particles.length - 1; i >= 0; i--) {
      const m = particles[i],
        d = m.userData,
        u = (now - d.born) / d.life;
      if (u >= 1 || reduced) {
        m.removeFromParent();
        m.material.dispose();
        particles.splice(i, 1);
        continue;
      }
      const dt = 1 / 60;
      d.v.y -= 9 * dt;
      m.position.addScaledVector(d.v, dt);
      m.rotation.x += d.spin * dt;
      m.rotation.z += d.spin * dt;
      m.material.opacity = 1 - u * u;
    }
    // New flags rise from the ground; new buildings pop up from a scaffold height.
    for (let i = rising.length - 1; i >= 0; i--) {
      const r = rising[i],
        u = reduced ? 1 : Math.min(1, (now - r.at) / r.ms);
      const back = 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
      if (r.kind === 'buy') r.obj.position.y = -0.7 * (1 - back);
      else r.obj.scale.set(Math.max(0.01, back), Math.max(0.01, u < 0.35 ? u / 0.35 * 0.3 : back), Math.max(0.01, back));
      if (u >= 1) {
        r.obj.position.y = r.kind === 'buy' ? 0 : r.obj.position.y;
        r.obj.scale.setScalar(1);
        burst(
          world,
          particles,
          r.x,
          r.kind === 'buy' ? 1.6 : 1.3,
          r.z,
          r.kind === 'buy' ? [r.color, '#fff3cf', '#f4c34f'] : ['#c59d6d', '#e8d2a6', r.color],
          r.kind === 'buy' ? 16 : 12,
          0.8,
        );
        rising.splice(i, 1);
      }
    }
    // Light follow: pan part-way toward the moving pawn and ease back afterwards.
    if (releaseAt && now >= releaseAt) {
      followTarget = null;
      releaseAt = 0;
    }
    const goal = followTarget === null ? 0 : 1;
    let camMoved = false;
    if (followTarget !== null) {
      const t = TILES[followTarget],
        before = followPos.clone();
      followPos.lerp(new T.Vector2(t.x, t.z), reduced ? 1 : 0.1);
      camMoved = before.distanceTo(followPos) > 0.002;
    }
    if (Math.abs(goal - followMix) > 0.002) {
      followMix += (goal - followMix) * (reduced ? 1 : 0.07);
      camMoved = true;
    } else followMix = goal;
    if (camMoved) resize();
    beacon.visible = !!lead;
    if (lead) {
      beacon.position.set(
        lead.g.position.x,
        lead.g.position.y + 2.4 + Math.sin(time * 5) * 0.08,
        lead.g.position.z,
      );
      beacon.rotation.y = time * 2.2;
      beacon.material.color.set(SEATS[cur.id]);
    }
    renderer.render(world, cam);
    if (featured && now < until) {
      featured.pose(time, false, state.cue.kind);
      const width = spotlight.offsetWidth,
        height = spotlight.offsetHeight,
        left = spotlight.offsetLeft,
        bottom = host.clientHeight - spotlight.offsetTop - height;
      renderer.setScissorTest(true);
      renderer.setScissor(left, bottom, width, height);
      renderer.setViewport(left, bottom, width, height);
      renderer.setClearColor(0xf1e6c7, 1);
      renderer.render(closeup, portraitCamera);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, host.clientWidth, host.clientHeight);
      renderer.setClearColor(0xe5e9d6, 0);
    } else if (!spotlight.hidden) {
      spotlight.hidden = true;
      featured = null;
    }
  }
  frameId = requestAnimationFrame(frame);
  return {
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      sizeObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      renderer.dispose();
      canvas.remove();
      tooltip.remove();
      spotlight.remove();
    },
    sync,
    select,
    track(id) {
      if (!Number.isInteger(id)) return;
      followTarget = id;
      releaseAt = 0;
    },
    release(ms = 0) {
      if (followTarget === null) return;
      if (!releaseAt) releaseAt = performance.now() + ms;
    },
    project(tile, player) {
      const q = Number.isInteger(player) ? pawns[player] : null;
      const v = q
        ? q.g.position.clone().setY(q.g.position.y + 1.6)
        : TILES[tile]
          ? new T.Vector3(TILES[tile].x, 0.95, TILES[tile].z)
          : null;
      if (!v) return null;
      v.project(cam);
      return { x: ((v.x + 1) / 2) * host.clientWidth, y: ((1 - v.y) / 2) * host.clientHeight };
    },
    zoom: adjust,
    home() {
      yaw = portraitLayout ? -1.62 : -0.53;
      zoom = DEFAULT_ZOOM;
      focused = null;
      introScale = 1;
      followTarget = null;
      followMix = 0;
      releaseAt = 0;
      resize();
    },
    intro() {
      if (reduced) return;
      introScale = 0.84;
      introAt = performance.now();
      resize();
    },
    lost: () => renderer.getContext().isContextLost(),
    labels() {
      labels = !labels;
      landmarkLabels.forEach((l) => (l.visible = labels));
      flags.forEach((v) => v.tag && (v.tag.visible = labels));
      return labels;
    },
    pause(v) {
      active = !v;
      prev = 0;
      slowFrames = 0;
    },
  };
}
function flatBoard(host, onSelect) {
  const el = document.createElement('div');
  el.className = 'flatboard';
  host.append(el);
  let state,
    selected,
    close = false;
  host.dataset.detail = 'overview';
  function render() {
    el.replaceChildren(
      ...TILES.map((t) => {
        const b = document.createElement('button');
        b.style.background = t.color;
        b.title = t.name;
        const mark = t.tag === 'chance' ? '?' : t.tag === 'fate' ? '!' : '';
        const symbol = ['🌼', '🌿', '🪺', '🦎', '🌾', '🐚'][t.group];
        const occupants = (state?.players || [])
          .filter((p) => p.alive && p.pos === t.id)
          .map((p) => '●' + (p.id + 1))
          .join(' ');
        b.className = mark ? 'event-square ' + t.tag : '';
        b.innerHTML =
          (mark ? '<strong>' + mark + '</strong>' : '') +
          (t.id + 1) +
          ' ' +
          t.name +
          (close ? ' ' + symbol : '') +
          (occupants ? ' <em>' + occupants + '</em>' : '');
        b.style.outline = t.id === selected ? '2px solid #53482e' : '';
        b.onclick = () => onSelect(t.id);
        return b;
      }),
    );
  }
  render();
  return {
    sync(s) {
      state = s;
      render();
    },
    select(id) {
      selected = id;
      render();
    },
    zoom(k) {
      close = k > 1;
      host.dataset.detail = close ? 'near' : 'overview';
      render();
    },
    home() {
      close = false;
      host.dataset.detail = 'overview';
      render();
    },
    labels() {
      return true;
    },
    pause() {},
  };
}
