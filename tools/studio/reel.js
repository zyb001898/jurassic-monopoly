// Offline render stage. The same meshes, rig updates, stride and note times
// are used in the island view. One scene is rendered at each clock time.
import { T, pi, clamp, smooth, sin } from '../../jurassic/isle/kit.js';
import { friend, signature } from '../../jurassic/isle/friends.js';
import { strideAt } from '../../jurassic/isle/tokens.js';
import { scheduleCue } from '../../jurassic/audio.js';
import { CAST, SEATS } from '../../jurassic/park.js';

const scenes = [
  ['whale', 'penguin'],
  ['naicha', 'frog', 'naigou'],
  ['dog', 'naishu', 'naidan', 'naichong'],
];
const SECOND = 9.2,
  THIRD = 14.9;
const bowl = 4.78,
  die = 6.75,
  laugh = 9.95;
const backdrop = new T.Scene();
const actors = scenes.map((ids) => ids.map((id, i) => friend(id, SEATS[i], backdrop)));

function lighting() {
  const key = new T.DirectionalLight(0xfff3ed, 1.934);
  key.position.set(4, 7, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1024);
  Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3, bottom: -2, near: 0.2, far: 22 });
  key.shadow.normalBias = 0.018;
  key.shadow.radius = 4;
  const rim = new T.DirectionalLight(0xfff3e2, 2.551);
  rim.position.set(-4, 5, -6);
  const bounce = new T.DirectionalLight(0xe0eeff, 1.06);
  bounce.position.set(-5, 0.3, 5);
  backdrop.add(new T.HemisphereLight(0xfff8f4, 0xf3dacb, 1.956), key, rim, bounce);
  const floor = new T.Mesh(
    new T.PlaneGeometry(75, 75),
    new T.ShadowMaterial({ color: 0x322839, opacity: 0.106, transparent: true }),
  );
  floor.rotation.x = -pi / 2;
  floor.position.y = -0.008;
  floor.receiveShadow = true;
  backdrop.add(floor);
}
lighting();
const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.setClearColor(0, 0);
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 64);
const sheet = document.createElement('canvas');
const ctx = sheet.getContext('2d', { alpha: false });
function typography(text, x, y, size, color = '#244840', weight = 700, align = 'center') {
  ctx.save();
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = align;
  ctx.font = weight + ' ' + size + 'px "PingFang SC","Noto Sans CJK SC",sans-serif';
  ctx.fillText(text, x, y);
  ctx.restore();
}
function heading(k, t, end) {
  ctx.fillStyle = '#264e46';
  ctx.beginPath();
  ctx.arc(54, 42, 18, 0, 2 * pi);
  ctx.fill();
  ctx.fillStyle = '#fff1cb';
  for (const [x, y, a, b] of [
    [0, 4, 6.4, 5.1],
    [-7, -2, 2.4, 3.8],
    [0, -6, 2.6, 4],
    [7, -2, 2.4, 3.8],
  ]) {
    ctx.beginPath();
    ctx.ellipse(54 + x, 42 + y, a, b, -x * 0.063, 0, pi * 2);
    ctx.fill();
  }
  typography('河谷大富翁', 85, 41, 19, '#244840', 800, 'left');
  typography(
    [
      '旅伴手册     /     01    过圈庆典',
      '旅伴手册     /     02    捧腹大笑',
      '旅伴手册     /     03    出发绝活',
    ][k],
    1240,
    41,
    17,
    '#786956',
    600,
    'right',
  );
  ctx.fillStyle = '#d8c8b5';
  ctx.fillRect(36, 702, 1208, 2);
  ctx.fillStyle = '#c68648';
  ctx.fillRect(36, 701, (1208 * t) / end, 3);
}
const cast = (k, i) => scenes[k][i];
function action(k, i, t) {
  let elapsed = -1,
    kind = signature[cast(k, i)];
  if (k === 0) elapsed = t - (i ? die : bowl);
  if (k === 1) {
    elapsed = t - laugh - [0.355, 0, 0.672][i];
    kind = 'laugh';
  }
  if (k === 2) elapsed = t - THIRD - 0.21 - i * 0.428;
  return { elapsed, kind };
}
function pose(k, i, t) {
  const extra = {};
  let x,
    size = 1;
  let yaw;
  if (k === 0) {
    x = i ? 1.045 : -1.055;
    const u = smooth((t - 0.414) / 4.012);
    yaw = -2 * pi * u + (i ? -0.117 : 0.154) * smooth((t - 4.1) / 1.88);
  } else if (k === 1) {
    x = (i - 1) * 1.635;
    size = [0.779, 1.039, 0.764][i];
    yaw = [0.314, -0.032, -0.411][i];
    if (i !== 1) {
      const u = clamp((t - SECOND) / 1.034);
      const a = strideAt(
        { origin: 0, distance: 1.426, start: 0, length: 1, cycles: 2 },
        1,
        u,
        size,
        i === 0,
      );
      Object.assign(extra, a);
      x += (i - 1) * 1.426 * (1 - a.progress);
      yaw += (1 - i) * 1.065 * (1 - smooth((u - 0.508) / 0.492));
    }
  } else {
    x = [-2.313, -0.809, 0.925, 2.308][i];
    size = [0.789, 0.891, 0.91, 0.917][i];
    yaw = (1.5 - i) * 0.118 + 0.144 * sin(t * 2 + i);
  }
  const actor = actors[k][i];
  actor.g.position.x = x;
  actor.g.scale.setScalar(size);
  const skill = action(k, i, t);
  actor.draw({ ...extra, ...skill, index: i, time: t, yaw });
  return x;
}
window.createStage = (width) => {
  const height = (width * 9) / 16;
  sheet.width = width;
  sheet.height = height;
  renderer.setPixelRatio(1);
  renderer.setSize(width, height);
  ctx.setTransform(width / 1280, 0, 0, width / 1280, 0, 0);
  return actors.map((row) => row.map((a) => a.height));
};
window.frameAt = ([t, end]) => {
  const k = t < SECOND ? 0 : t < THIRD ? 1 : 2;
  const d = [1.359, 1.448, 1.776][k],
    cy = [1.016, 1.097, 0.961][k];
  Object.assign(camera, { left: (-d * 16) / 9, right: (d * 16) / 9, top: d, bottom: -d });
  camera.position.set(0, cy + 0.82, 11);
  camera.lookAt(0, cy, 0);
  camera.updateProjectionMatrix();
  for (const [j, row] of actors.entries()) for (const actor of row) actor.g.visible = k === j;
  const xs = actors[k].map((_, i) => pose(k, i, t));
  renderer.render(backdrop, camera);
  if (renderer.getContext().isContextLost() || !renderer.info.render.triangles)
    throw Error('Studio rendering failed at ' + t);
  const gradient = ctx.createRadialGradient(645, 327, 116, 640, 340, 790);
  gradient.addColorStop(0, '#fffcf6');
  gradient.addColorStop(1, ['#eae2df', '#efe4ce', '#d8e5dd'][k]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.drawImage(renderer.domElement, 0, 0, 1280, 720);
  heading(k, t, end);
  const labels = scenes[k].map((id) => CAST[id].name);
  for (const [i, name] of labels.entries()) {
    const x = 640 + (xs[i] * 360) / d;
    const { elapsed } = action(k, i, t);
    const strong = elapsed > 0 && elapsed < (k === 1 ? 4.135 : 2.07);
    if (k === 1 && i !== 1) ctx.globalAlpha = smooth((t - SECOND - 0.36) / 0.48);
    const y = k === 2 ? 638 : 672;
    typography(name, x, y, 24, strong ? '#995625' : '#28473d');
    if (k === 2) typography(CAST[cast(k, i)].skill, x, y + 32, 17, '#75644f', 500);
    ctx.globalAlpha = 1;
  }
  const wash = 1 - Math.min(1, ...[SECOND, THIRD].map((c) => Math.abs(t - c) / 0.183));
  if (wash > 0) {
    ctx.fillStyle = 'rgba(255,250,241,' + smooth(wash) + ')';
    ctx.fillRect(0, 0, 1280, 720);
  }
  return sheet.toDataURL('image/jpeg', 0.974).split(',')[1];
};
window.soundtrack = async (seconds) => {
  const rate = 44100;
  const c = new OfflineAudioContext(1, Math.round(seconds * rate), rate);
  for (const [name, t] of [
    ['trail', 0.28],
    ['bowl', bowl],
    ['chirp', die + 0.21],
    ['step', SECOND + 0.35],
    ['step', SECOND + 0.77],
    ['laugh', laugh + 0.23],
    ['laugh', laugh + 1.45],
    ['laugh', laugh + 2.816],
    ['guard', THIRD + 0.43],
    ['coin', THIRD + 1.12],
    ['flight', THIRD + 1.853],
    ['bond', seconds - 1],
  ]) {
    if (t > 0 && t < seconds) scheduleCue(c, name, t);
  }
  const sound = await c.startRendering();
  const bytes = new Uint8Array(sound.getChannelData(0).buffer);
  let data = '';
  for (let i = 0; i < bytes.length; i += 32768)
    data += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(data);
};
