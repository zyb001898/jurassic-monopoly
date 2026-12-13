// One transparent, independently lit turntable per open dialog. The photo viewer
// never moves a mesh out of the board or changes its clock, RNG or camera.
import { T, clamp, group } from './isle/kit.js';

export function studio(canvas, { portrait = false, animate }) {
  let renderer;
  const options = { antialias: true, alpha: true, powerPreference: 'high-performance' };
  try {
    const context = canvas.getContext('webgl2', options);
    if (!context) return null;
    renderer = new T.WebGLRenderer({ canvas, context, ...options });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, portrait ? 1.5 : 1), 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    holder = group(scene);
  const camera = portrait
    ? new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 64)
    : new T.PerspectiveCamera(29, 1.6, 0.1, 80);
  const key = new T.DirectionalLight(0xfff1e7, portrait ? 1.965 : 1.83);
  key.position.set(4, 7, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  const span = portrait ? 2.86 : 5;
  Object.assign(key.shadow.camera, {
    left: -span,
    right: span,
    top: span,
    bottom: -span,
    near: 0.21,
    far: 28,
  });
  key.shadow.normalBias = portrait ? 0.018 : 0.022;
  const rim = new T.DirectionalLight(0xfff2d4, portrait ? 2.744 : 2.31);
  rim.position.set(-3, 5, -5);
  const bounce = new T.DirectionalLight(0xe7edff, portrait ? 1.041 : 0.76);
  bounce.position.set(-5, 0.3, 5);
  scene.add(new T.HemisphereLight(0xfff8f1, 0xf7d7cb, portrait ? 2.012 : 1.924), key, rim, bounce);
  const ground = new T.Mesh(
    new T.PlaneGeometry(40, 40),
    new T.ShadowMaterial({ color: 0x362137, opacity: portrait ? 0.085 : 0.13, transparent: true }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.008;
  ground.receiveShadow = true;
  scene.add(ground);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let dragging = null,
    frame = 0,
    previous = 0,
    lastInput = 0,
    dirty = true;
  const lens = { yaw: 0, pitch: 0.08, zoom: 1, spinning: !portrait };
  function move(change = {}) {
    Object.assign(lens, change);
    dirty = true;
    lastInput = performance.now();
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w < 2 || h < 2) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (document.hidden || !camera.aspect || (now - previous < 16 && !dirty)) return;
    const dt = Math.min(0.07, (now - previous) / 1000);
    previous = now;
    if (!dragging && !reduced.matches && lens.spinning && now - lastInput > 3200) lens.yaw += dt * 0.114;
    holder.rotation.y = lens.yaw;
    const paint = animate({ now, dt, camera, lens, reduced: reduced.matches });
    if (paint === false && !dirty) return;
    renderer.render(scene, camera);
    dirty = false;
  }
  canvas.style.touchAction = 'none';
  canvas.onpointerdown = (e) => {
    dragging = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: lens.yaw, pitch: lens.pitch };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (dragging?.id !== e.pointerId) return;
    move({
      yaw: dragging.yaw + (e.clientX - dragging.x) * 0.011,
      pitch: clamp(dragging.pitch + (e.clientY - dragging.y) * 0.006, -0.13, 1.15),
    });
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    move({ zoom: clamp(lens.zoom * Math.exp(-e.deltaY * 0.001), 0.72, 1.85) });
  };
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      () => {
        dragging = null;
        move();
      };
  canvas.onkeydown = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    move({ yaw: lens.yaw + (step * Math.PI) / 8 });
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  frame = requestAnimationFrame(draw);
  return {
    holder,
    ground,
    move,
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.onwheel =
        canvas.onpointerdown =
        canvas.onpointermove =
        canvas.onpointerup =
        canvas.onpointercancel =
        canvas.onlostpointercapture =
        canvas.onkeydown =
          null;
      ground.geometry.dispose();
      ground.material.dispose();
      key.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
