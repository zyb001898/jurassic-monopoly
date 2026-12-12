import { T, vec, group, ao, clamp, smooth } from './isle/kit.js';
import { creature } from './isle/fauna.js';
import { SPECIES } from './species.js';
export const CODEX = SPECIES;

// An independent, transparent photo studio. The geometry is shared with the habitats.
export function createCodex(canvas, kind) {
  let renderer;
  try {
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(29, 1.6, 0.1, 80);
  const key = new T.DirectionalLight(0xffefd6, 1.83);
  key.position.set(4, 7, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.21, far: 28 });
  key.shadow.normalBias = 0.022;
  const rim = new T.DirectionalLight(0xffedc2, 2.31);
  rim.position.set(-3, 5, -5);
  const bounce = new T.DirectionalLight(0xe3eeff, 0.76);
  bounce.position.set(-5, 0.3, 5);
  scene.add(new T.HemisphereLight(0xfff8ec, 0xf7c8bc, 1.924), key, rim, bounce);
  const ground = new T.Mesh(
    new T.PlaneGeometry(40, 40),
    new T.ShadowMaterial({ color: 0x362137, opacity: 0.13, transparent: true }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const holder = group(scene),
    shadow = ao(holder, 0, 0, 0, 5.9, 2.7, 0.37);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let yaw = -0.59,
    pitch = 0.209,
    zoom = 1,
    dragging = null,
    frame = 0,
    previous = 0,
    lastInput = -1e5,
    response = -1e5;
  let a, extent, current;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w < 2 || h < 2) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function show(id) {
    if (a) a.root.removeFromParent();
    current = id;
    a = creature(holder, id);
    const center = a.bounds.getCenter(vec());
    a.root.position.copy(center).negate();
    extent = a.bounds.getSize(vec());
    yaw = id === 'wing' ? -1.21 : -0.61;
    ground.position.y = -extent.y / 2 - 0.03;
    shadow.position.y = ground.position.y + 0.005;
    zoom = 1;
    pitch = id === 'wing' ? 0.388 : 0.207;
    lastInput = performance.now();
  }
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (document.hidden || now - previous < (reduced ? 90 : 16)) return;
    const dt = Math.min(0.07, (now - previous) / 1000);
    previous = now;
    const t = now / 1000;
    if (!reduced && !dragging && now - lastInput > 3200) yaw += dt * 0.114;
    holder.rotation.y = yaw;
    const u = clamp((now - response) / 2180),
      action = smooth(u / 0.21) * smooth((1 - u) / 0.46);
    a.pose(reduced ? 0.6 : t, action);
    const airborne = current === 'wing';
    if (airborne)
      a.root.position.y = 0.11 * Math.sin(t * 1.57) + 0.37 * action - a.bounds.getCenter(vec()).y;
    const span = Math.max(extent.x, extent.z);
    const range =
      Math.max(extent.y * 1.26 + span * 0.174, (1.21 * span) / camera.aspect, airborne ? 4.36 : 3.55) /
        (2 * Math.tan((camera.fov * Math.PI) / 360) * zoom) +
      0.85;
    camera.position.set(0, Math.sin(pitch) * range, Math.cos(pitch) * range);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  canvas.style.touchAction = 'none';
  canvas.onpointerdown = (e) => {
    dragging = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (dragging?.id !== e.pointerId) return;
    lastInput = performance.now();
    yaw = dragging.yaw + (e.clientX - dragging.x) * 0.011;
    pitch = clamp(dragging.pitch + (e.clientY - dragging.y) * 0.006, -0.13, 1.15);
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    lastInput = performance.now();
    zoom = clamp(zoom * Math.exp(-e.deltaY * 0.001), 0.72, 1.85);
  };
  canvas.onpointerup = canvas.onpointercancel = () => {
    dragging = null;
    lastInput = performance.now();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  show(kind);
  frame = requestAnimationFrame(draw);
  return {
    show,
    react: () => {
      response = performance.now();
      lastInput = response;
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.onwheel =
        canvas.onpointerdown =
        canvas.onpointermove =
        canvas.onpointerup =
        canvas.onpointercancel =
          null;
      ground.geometry.dispose();
      ground.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
