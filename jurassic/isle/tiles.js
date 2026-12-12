import {
  T,
  world,
  pi,
  TAU,
  group,
  cube,
  cyl,
  ball,
  ring,
  mesh,
  mark,
  canvasTexture,
  plaque,
  ao,
  bake,
  luminous,
  glow,
} from './kit.js';
import { route, habitats } from './route.js';
import { SEATS } from '../park.js';
const ink = '#133f38',
  gold = '#ffc056',
  ivory = '#fff0bd',
  wood = '#91502e';
const marks = {
  bank: '¥',
  stock: '↗',
  start: '➜',
  diner: '♨',
  cafe: '☕',
  hospital: '+',
  chance: '?',
  fate: '!',
  cable: '⇄',
  jail: '▥',
  shop: '◆',
};
const colors = {
  start: '#f57333',
  chance: '#ffb22b',
  fate: '#b966c9',
  hospital: '#da5342',
  bank: '#e2a04b',
  diner: '#ff743a',
  cafe: '#c67541',
  cable: '#49aece',
  shop: '#e49225',
  jail: '#718b99',
  stock: '#0e9a85',
};
// One footprint, six local rooflines. Floors and the studs on the fascia show level from two angles.
function propertyModel(tower, t, n, color) {
  const roof = n * 0.316;
  const walls = ['#ffdf9f', '#b56834', '#f1a84c', '#475267', '#ebfff1', '#c9c2f5'];
  const trim = ['#f58034', '#197355', '#8f4327', '#ff6a26', '#246999', '#6351a4'];
  const rim = trim[t.group],
    facade = walls[t.group];
  for (let i = 0; i < n; i++) {
    const y = 0.158 + i * 0.316;
    if (t.group === 4) {
      cyl(tower, i % 2 ? '#ff7050' : ivory, 0, y, 0, 0.312, 0.333, 0.329, 12);
      cyl(tower, rim, 0, y + 0.139, 0, 0.34, 0.34, 0.044, 12);
    } else {
      cube(tower, facade, 0, y, 0, 0.61, 0.325, 0.59, 0.04);
      cube(tower, rim, 0, y + 0.129, 0, 0.655, 0.061, 0.64, 0.025);
      for (const x of [-1, 1]) cube(tower, wood, x * 0.275, y, 0.305, 0.042, 0.32, 0.048);
    }
    for (const k of [-1, 1]) {
      const z = t.group === 4 ? 0.266 : 0.304;
      const window = group(tower, 0.125 * k, y, z);
      if (t.group === 4) window.rotation.y = k * 0.409;
      cube(window, ink, 0, 0, 0, 0.184, 0.182, 0.046, 0.018);
      cube(window, i % 2 ? '#ffdb79' : '#76dadd', 0, 0.006, 0.023, 0.122, 0.109, 0.042, 0.013);
    }
    if (t.group === 1)
      for (let j = -1; j <= 1; j++) cube(tower, '#ffcb7d', 0.18 * j, y - 0.113, 0.337, 0.063, 0.119, 0.055);
  }
  if (!n) return;
  const cap = group(tower, 0, roof, 0);
  if (t.meal) {
    cube(cap, ivory, 0, 0.064, 0, 0.71, 0.15, 0.701, 0.046);
    for (let k = -3; k <= 3; k++) {
      const c = k % 2 ? '#fc5635' : ivory;
      cube(cap, c, k * 0.1, 0.067, 0.359, 0.102, 0.056, 0.288, 0.019).rotation.x = 0.42;
      ball(cap, c, k * 0.1, 0.001, 0.489, 0.052, 0.063, 0.042, 7);
    }
    cyl(cap, '#a85823', 0, 0.198, 0, 0.219, 0.226, 0.083, 12);
    ball(cap, gold, 0, 0.257, 0, 0.225, 0.095, 0.225, 10);
  } else if (t.group === 0) {
    cyl(cap, wood, 0, 0.016, 0, 0.549, 0.549, 0.074, 4).rotation.y = pi / 4;
    cyl(cap, rim, 0, 0.181, 0, 0.098, 0.58, 0.311, 4).rotation.y = pi / 4;
    cube(cap, ink, -0.196, 0.26, -0.119, 0.114, 0.262, 0.126, 0.02);
  } else if (t.group === 1) {
    for (const x of [-1, 1])
      cube(cap, rim, x * 0.185, 0.158, 0, 0.591, 0.1, 0.762, 0.021).rotation.z = -x * 0.837;
    cube(cap, wood, 0, 0.351, 0, 0.105, 0.115, 0.779, 0.034);
  } else if (t.group === 2) {
    cube(cap, wood, 0, 0.032, 0, 0.764, 0.101, 0.742, 0.023);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        if (i || j) cube(cap, ivory, i * 0.293, 0.127, j * 0.293, 0.157, 0.154, 0.159, 0.025);
  } else if (t.group === 3) {
    cyl(cap, ink, 0, 0.09, 0, 0.317, 0.46, 0.22, 8);
    cyl(cap, rim, 0, 0.202, 0, 0.343, 0.343, 0.069, 8);
    for (let x of [-0.183, 0.183]) {
      cyl(cap, wood, x, 0.295, 0, 0.096, 0.101, 0.16, 8);
      cyl(cap, gold, x, 0.396, 0, 0.12, 0.117, 0.04, 8);
    }
  } else if (t.group === 4) {
    cyl(cap, rim, 0, 0.044, 0, 0.412, 0.412, 0.1, 12);
    cyl(cap, gold, 0, 0.216, 0, 0.176, 0.177, 0.24, 8);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) cyl(cap, ink, x * 0.136, 0.201, z * 0.136, 0.022, 0.022, 0.216, 6);
    cyl(cap, '#ee452f', 0, 0.393, 0, 0.061, 0.331, 0.17, 8);
  } else {
    cyl(cap, ink, 0, 0.041, 0, 0.398, 0.399, 0.1, 12);
    ball(cap, rim, 0, 0.054, 0, 0.358, 0.319, 0.358, 16);
    ring(cap, gold, 0, 0.139, 0, 0.349, 0.026, 16);
    cube(cap, ivory, 0, 0.282, 0.146, 0.089, 0.231, 0.214, 0.044).rotation.x = 0.59;
  }
  cube(tower, color, 0, 0.019, 0, 0.712, 0.068, 0.711, 0.021);
}

function face(t) {
  return canvasTexture(384, 256, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    ctx.fillStyle = ctx.strokeStyle = '#fff0bf';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (t.tag === 'stock') {
      ctx.beginPath();
      ctx.moveTo(-80, 54);
      ctx.lineTo(-37, 12);
      ctx.lineTo(-8, 30);
      ctx.lineTo(66, -49);
      ctx.lineTo(25, -48);
      ctx.moveTo(66, -49);
      ctx.lineTo(67, -5);
      ctx.stroke();
    } else if (marks[t.tag]) {
      ctx.font = 'bold 137px sans-serif';
      ctx.fillText(marks[t.tag], 0, 4);
    } else if (habitats[t.id]) {
      ctx.beginPath();
      ctx.ellipse(0, 24, 54, 34, 0, 0, TAU);
      ctx.fill();
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.ellipse(i * 48, -37 + Math.abs(i) * 19, 16, 29, i * 0.45, 0, TAU);
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(-77, 44);
      ctx.lineTo(-9, -46);
      ctx.lineTo(24, 0);
      ctx.lineTo(43, -26);
      ctx.lineTo(82, 44);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(51, -57, 13, 0, TAU);
      ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.font = 'bold 38px sans-serif';
    ctx.fillText(String(t.id + 1).padStart(2, '0'), -166, -93);
    ctx.beginPath();
    ctx.moveTo(135, -18);
    ctx.lineTo(152, 0);
    ctx.lineTo(135, 18);
    ctx.stroke();
  });
}
export function tiles() {
  const barriers = new Map();
  const lamp = luminous('#ffcd6c', '#ffb745', 0.31);
  const spots = route.map((t) => {
    const p = mark(group(world, t.x, t.y, t.z), 'tile' + t.id);
    p.rotation.y = t.a;
    const w = t.width,
      h = 2.12;
    const color = colors[t.tag] || t.tint;
    cube(p, wood, 0, 0.173, 0, w, 0.602, h, 0.113);
    cube(p, ivory, 0, 0.527, 0, w + 0.019, 0.169, h + 0.026, 0.065);
    cube(p, color, 0, 0.662, 0, w - 0.038, 0.176, h, 0.072);
    let tex = mesh(
      p,
      new T.PlaneGeometry(w - 0.14, h - 0.153),
      new T.MeshBasicMaterial({ map: face(t), transparent: true, opacity: 0.958, depthWrite: false }),
      0,
      0.754,
      0,
    );
    tex.rotation.x = -pi / 2;
    tex.castShadow = tex.receiveShadow = false;
    cube(p, ink, 0, 0.298, 1.072, w - 0.23, 0.484, 0.144, 0.061).rotation.x = -0.236;
    const label = plaque(p, t.name, 0, 0.311, 1.157, w - 0.53, 0.438, '#fff4cf', 147);
    label.rotation.x = -0.236;
    for (let s of [-1, 1]) ball(p, lamp, s * (w * 0.5 - 0.211), 0.339, 1.16, 0.047, 0.047, 0.035, 7);
    const st = group(p);
    cyl(st, wood, w * 0.494, 0.56, -0.998, 0.059, 0.081, 1.147, 8);
    cyl(st, lamp, w * 0.494, 1.126, -0.998, 0.147, 0.126, 0.287, 8);
    cyl(st, ink, w * 0.494, 1.336, -0.998, 0.022, 0.237, 0.163, 7);
    glow(st, w * 0.494, 1.145, -0.915, 1.664, '#ff9b26', 1.04);
    ao(p, 0, 0.044, 0, w * 1.58, h * 1.62, 0.62);
    bake(p);
    return { p, label, tex };
  });
  const lead = group();
  ring(lead, '#fff48b', 0, 0.027, 0, 0.83, 0.049, 44);
  ring(lead, '#f49023', 0, 0.014, 0, 0.882, 0.026, 44);
  const selected = group(),
    lit = luminous('#fff287', '#ffd429', 0.66);
  for (let s of [-1, 1])
    for (let j of [-1, 1]) {
      cube(selected, lit, s * 1.25, 0.783, j * 0.841, 0.089, 0.075, 0.436, 0.035);
      cube(selected, lit, s * 1.035, 0.783, j * 1.021, 0.5, 0.075, 0.075, 0.033);
    }
  selected.visible = false;
  const arrow = group();
  cyl(arrow, lit, 0, 0, 0, 0.222, 0.006, 0.323, 5);
  cyl(arrow, ink, 0, 0.176, 0, 0.217, 0.245, 0.052, 5);
  const properties = new Map();
  function sync(s, info) {
    route.forEach((t) => {
      const closed = s.blocks?.[t.id] !== undefined;
      if (closed && !barriers.has(t.id)) {
        const f = group(spots[t.id].p, 0, 0.758, -0.597);
        for (let j of [-1, 1]) cyl(f, wood, j * 0.719, 0.32, 0, 0.051, 0.068, 0.698, 7);
        for (let i = -4; i <= 4; i++)
          cube(f, i % 2 ? ivory : '#ed4a23', i * 0.202, 0.518, 0.036, 0.202, 0.235, 0.139);
        barriers.set(t.id, f);
      }
      if (barriers.has(t.id)) barriers.get(t.id).visible = closed;
      const own = s.ownership?.[t.id],
        prior = properties.get(t.id),
        rent = own?.mortgaged
          ? '已抵押'
          : own
            ? s.phase === 'roam'
              ? own.level + ' 级'
              : info.rentLabel?.(t.id)
            : '',
        key = own ? [own.player, own.level, own.buildingType, rent].join('-') : '';
      if ((prior?.key || '') === key) return;
      if (prior) {
        prior.g.removeFromParent();
        prior.label.material.map.dispose();
        prior.label.material.dispose();
        prior.label.geometry.dispose();
        prior.batched.geometry.dispose();
        properties.delete(t.id);
      }
      if (!own) return;
      const color = SEATS[own.player],
        g = group(spots[t.id].p, 0, 0, 0);
      cube(g, color, 0, 0.564, 1.115, t.width - 0.17, 0.109, 0.084, 0.037);
      const tower = group(g, -t.width * 0.5 + 0.364, 0.74, -0.566);
      const n = Math.min(5, own.level);
      propertyModel(tower, t, n, color);
      for (let i = 0; i < n; i++)
        cube(g, ivory, 0.157 * (i - (n - 1) / 2), 0.57, 1.161, 0.096, 0.073, 0.023, 0.009);
      const poleHeight = n * 0.316 + 1.134;
      cyl(tower, wood, 0, poleHeight * 0.5, 0, 0.026, 0.035, poleHeight, 7);
      cube(tower, color, 0.278, poleHeight - 0.23, 0, 0.542, 0.312, 0.061, 0.018);
      ball(tower, gold, 0, poleHeight, 0, 0.068, 0.068, 0.068, 9);
      cube(g, ink, 0, 1.146, -0.998, 1.364, 0.371, 0.122, 0.036);
      const label = plaque(g, String(rent || '已购'), 0, 1.154, -0.924, 1.246, 0.298, ivory, 124);
      const batched = bake(g);
      properties.set(t.id, { key, g, label, batched, start: performance.now() });
    });
  }
  function tick(now) {
    for (const p of properties.values()) p.g.scale.y = Math.min(1, 0.05 + (now - p.start) / 431);
  }
  return { spots, lead, arrow, selected, sync, tick };
}
