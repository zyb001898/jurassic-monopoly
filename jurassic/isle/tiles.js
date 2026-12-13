import {
  T,
  world,
  pi,
  TAU,
  group,
  cube,
  cyl,
  ball,
  mesh,
  mark,
  canvasTexture,
  plaque,
  ao,
  bake,
  luminous,
  glow,
} from './kit.js';
import { places as route, habitats } from './route.js';
import { TRAILS } from '../expeditions.js';
import { paths } from './paths.js';
import { concessions } from './concessions.js';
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
function face(t) {
  return canvasTexture(384, 256, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    ctx.fillStyle = ctx.strokeStyle = '#fff0bf';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (t.stop) {
      ctx.lineWidth = 7;
      ctx.fillStyle = ctx.strokeStyle = '#fff0c0';
      const draw = (path, fill = false) => {
        const p = new Path2D(path);
        if (fill) ctx.fill(p);
        else ctx.stroke(p);
      };
      switch (t.stop) {
        case 'track':
          draw(
            'M-60 -4Q-80 -39 -62 -59Q-49 -78 -37 -40Q-33 -16 -60 -4 M27 9Q13 -25 25 -56Q37 -80 51 -52Q65 -17 27 9 M-48 11Q-30 -5 -11 20Q-6 43 -31 43Q-59 42 -48 11 M27 20Q51 12 55 42Q53 56 34 55Q8 50 27 20',
            true,
          );
          break;
        case 'fork':
          draw('M0 56V-8L-45 -48M0 -8L45 -48 M-45 -22V-48H-19 M19 -48H45V-22');
          break;
        case 'camp':
          draw('M-70 41L-4 -58L58 41ZM-45 41L-5 -16L31 41M-4 -58L45 -58L98 41H58');
          break;
        case 'hazard':
          draw('M-66 39L-33 14L-10 38L26 -8L47 13L82 -21 M-27 1L-2 -31L-18 -32L19 -69L10 -41L36 -43Z');
          break;
        case 'relic':
          draw('M-76 -13Q-71 -59 0 -59T76 -13V47H-76ZM-76 -10H76M-15 -11H15V16H-15ZM-52 -48V47M52 -48V47');
          break;
        case 'bond':
          draw('M0 54C-122 -12 -49 -88 0 -42C49 -88 122 -12 0 54Z', true);
          break;
        case 'outlook':
          draw('M-34 63V-67Q-12 -74 27 -59Q48 -52 77 -64L62 -9L72 7Q52 19 24 8Q-7 -4 -34 2');
          break;
      }
      ctx.fillStyle = TRAILS[t.trail].bright;
      ctx.font = 'bold 38px "PingFang SC","Noto Sans CJK SC",sans-serif';
      ctx.fillText(t.name, 0, 88, 225);
      return;
    }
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
    if (t.next.length > 1) {
      ctx.beginPath();
      ctx.moveTo(83, 0);
      ctx.lineTo(126, 0);
      ctx.moveTo(83, 0);
      ctx.lineTo(128, -77);
      ctx.lineTo(100, -68);
      ctx.moveTo(128, -77);
      ctx.lineTo(133, -48);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(135, -18);
    ctx.lineTo(152, 0);
    ctx.lineTo(135, 18);
    ctx.stroke();
  });
}
export function tiles() {
  paths();
  const barriers = new Map();
  const lamp = luminous('#ffcd6c', '#ffb745', 0.31);
  const spots = route.map((t) => {
    const p = mark(group(world, t.x, t.y, t.z), 'tile' + t.id);
    p.rotation.y = t.a;
    const w = t.width,
      h = 2.12;
    const color = colors[t.tag] || t.tint;
    if (t.stop) {
      cyl(p, wood, 0, 0.068, 0, 1.141, 1.145, 1.033, 14);
      cyl(p, '#cd8446', 0, 0.517, 0, 1.257, 1.23, 0.194, 14);
      cyl(p, TRAILS[t.trail].bright, 0, 0.602, 0, 1.24, 1.257, 0.078, 14);
      cyl(p, color, 0, 0.684, 0, 1.196, 1.243, 0.128, 14);
      const tex = mesh(
        p,
        new T.PlaneGeometry(2.542, 1.716),
        new T.MeshBasicMaterial({
          map: face(t),
          transparent: true,
          depthWrite: false,
        }),
        0,
        0.762,
        0,
      );
      tex.rotation.x = -pi / 2;
      tex.castShadow = tex.receiveShadow = false;
      const label = plaque(p, t.name, 0, 0.364, 1.121, 1.46, 0.314, '#ffedc2', 132);
      label.rotation.x = -0.179;
      cube(p, ink, 0, 0.332, 1.059, 1.63, 0.418, 0.11, 0.044).rotation.x = -0.179;
      ao(p, 0, 0.023, 0, 3.293, 3.149, 0.631);
      bake(p);
      return { p, label, tex };
    }
    cube(p, '#875232', 0, 0.168, 0, w - 0.052, 0.633, h - 0.03, 0.16);
    cube(p, ivory, 0, 0.51, 0, w + 0.019, 0.233, h + 0.026, 0.088);
    cube(p, color, 0, 0.662, 0, w - 0.061, 0.176, h - 0.082, 0.072);
    for (const s of [-1, 1])
      for (const k of [-1, 1])
        cyl(p, '#ffda7a', s * (w / 2 - 0.169), 0.74, 0.887 * k, 0.049, 0.057, 0.03, 8);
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
    for (let s of [-1, 1]) ball(p, gold, s * (w * 0.5 - 0.211), 0.339, 1.16, 0.047, 0.047, 0.035, 7);
    const st = group(p);
    cyl(st, wood, w * 0.494, 0.56, -0.998, 0.059, 0.081, 1.147, 8);
    cyl(st, lamp, w * 0.494, 1.126, -0.998, 0.147, 0.126, 0.287, 8);
    cyl(st, ink, w * 0.494, 1.336, -0.998, 0.022, 0.237, 0.163, 7);
    glow(st, w * 0.494, 1.145, -0.915, 1.664, '#ff9b26', 1.04);
    ao(p, 0, 0.044, 0, w * 1.58, h * 1.62, 0.62);
    bake(p);
    return { p, label, tex };
  });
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
  const deeds = concessions(spots);
  function sync(s, info, options) {
    const occupied = new Set(s.players.filter((p) => p.alive).map((p) => p.pos));
    route.forEach((t) => {
      // Keep tile art legible under a moving character without bright patches
      // shining through feet and the soft contact shadow.
      spots[t.id].tex.material.opacity = occupied.has(t.id) ? 0.43 : 0.958;
      const closed = s.blocks?.[t.id] !== undefined;
      if (closed && !barriers.has(t.id)) {
        const f = group(spots[t.id].p, 0, 0.758, -0.597);
        for (let j of [-1, 1]) cyl(f, wood, j * 0.719, 0.32, 0, 0.051, 0.068, 0.698, 7);
        for (let i = -4; i <= 4; i++)
          cube(f, i % 2 ? ivory : '#ed4a23', i * 0.202, 0.518, 0.036, 0.202, 0.235, 0.139);
        barriers.set(t.id, f);
      }
      if (barriers.has(t.id)) barriers.get(t.id).visible = closed;
      if (t.kind === 'property') deeds.sync(t, s, info, options);
    });
  }
  return { spots, arrow, selected, sync, tick: deeds.tick, frame: deeds.frame };
}
