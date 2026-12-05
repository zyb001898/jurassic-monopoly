import * as T from '../dist/vendor/three.module.js';
import { dinosaur } from './sculpt.js';

export const CODEX = [
  {
    id: 'long',
    name: '梁龙',
    era: '晚侏罗世 · 约 1.5 亿年前',
    tag: '长颈蜥脚类',
    tile: 2,
    text: '脖子和尾巴几乎占体长的一半，河湾边的高树是它最常光顾的食堂。',
    show: '有游客落地时抬头吃叶，叶子落进河里。',
  },
  {
    id: 'horn',
    name: '三角龙',
    era: '晚白垩世 · 约 6800 万年前',
    tag: '角龙类',
    tile: 5,
    text: '颈盾用来辨认同伴和展示，三只角是它最醒目的名片。',
    show: '有游客落地时刨两下土，抖一抖颈盾。',
  },
  {
    id: 'wing',
    name: '翼龙',
    era: '飞行爬行动物展区',
    tag: '翼龙类',
    tile: 13,
    text: '不是恐龙，而是会飞的爬行动物。翼膜张开后可以滑翔很长一段距离。',
    show: '有游客落地时俯冲掠过索道，再回到崖顶。',
  },
  {
    id: 'rex',
    name: '霸王龙',
    era: '晚白垩世 · 约 6700 万年前',
    tag: '兽脚类',
    tile: 19,
    text: '园区里最著名的掠食者，咬合力在陆生动物里数一数二。',
    show: '有游客落地时仰头短吼一声。',
  },
];

export function createCodex(canvas, kind) {
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xfff5d7, 0xc2c4ab, 2.1));
  const sun = new T.DirectionalLight(0xffebc6, 2.4);
  sun.position.set(-4, 8, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 30 });
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  const ground = new T.Mesh(
    new T.CylinderGeometry(2.7, 2.85, 0.16, 48),
    new T.MeshStandardMaterial({ color: '#a9c486', roughness: 0.95 }),
  );
  ground.position.y = 0.52;
  ground.receiveShadow = true;
  scene.add(ground);
  const rim = new T.Mesh(
    new T.TorusGeometry(2.7, 0.07, 8, 64),
    new T.MeshStandardMaterial({ color: '#d9c08e', roughness: 0.9 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.6;
  scene.add(rim);
  const camera = new T.PerspectiveCamera(30, 1.6, 0.1, 60);
  const holder = new T.Group();
  scene.add(holder);
  let model = null,
    yaw = -0.6,
    dragging = null,
    frame = 0,
    current = kind;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w < 2 || h < 2) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function show(next) {
    current = next;
    holder.clear();
    model = dinosaur(holder, next, 0, 0, yaw, 1, { hover: true });
    const tall = next === 'long' ? 1.95 : next === 'wing' ? 1.55 : 1.2,
      dist = next === 'long' ? 10.4 : next === 'wing' ? 8.2 : 6.6;
    camera.position.set(0, tall + dist * 0.32, dist);
    camera.lookAt(0, tall, 0);
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (!dragging) yaw += 0.004;
    holder.rotation.y = yaw;
    model?.(now / 1000);
    renderer.render(scene, camera);
  }
  canvas.style.touchAction = 'none';
  canvas.onpointerdown = (e) => {
    dragging = { id: e.pointerId, x: e.clientX, yaw };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (dragging && e.pointerId === dragging.id) yaw = dragging.yaw + (e.clientX - dragging.x) * 0.012;
  };
  canvas.onpointerup = canvas.onpointercancel = () => {
    dragging = null;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  show(kind);
  frame = requestAnimationFrame(tick);
  return {
    show,
    react: () => model?.react(),
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.onpointerdown = canvas.onpointermove = canvas.onpointerup = canvas.onpointercancel = null;
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
