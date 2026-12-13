import { vec, ao, clamp, smooth } from './isle/kit.js';
import { creature } from './isle/fauna.js';
import { SPECIES } from './species.js';
import { studio } from './studio.js';
export const CODEX = SPECIES;

export function createCodex(canvas, kind) {
  const stage = studio(canvas, { animate });
  if (!stage) return null;
  const { holder, ground, move } = stage;
  const gallery = new Map();
  const shadow = ao(holder, 0, 0, 0, 5.9, 2.7, 0.37);
  let a,
    extent,
    current,
    response = -1e5,
    resting = false;
  function show(id) {
    if (a) a.root.visible = false;
    current = id;
    if (!gallery.has(id)) gallery.set(id, creature(holder, id));
    a = gallery.get(id);
    a.root.visible = true;
    const center = a.bounds.getCenter(vec());
    a.root.position.copy(center).negate();
    extent = a.bounds.getSize(vec());
    ground.position.y = -extent.y / 2 - 0.03;
    shadow.position.y = ground.position.y + 0.005;
    response = -1e5;
    resting = false;
    move({ yaw: id === 'wing' ? -1.21 : -0.61, pitch: id === 'wing' ? 0.388 : 0.207, zoom: 1 });
    canvas.setAttribute(
      'aria-label',
      CODEX.find((v) => v.id === id).name + '的三维模型，可拖动或用左右方向键旋转',
    );
  }
  function animate({ now, camera, lens: { pitch, zoom }, reduced }) {
    const u = clamp((now - response) / 2180);
    const action = smooth(u / 0.21) * smooth((1 - u) / 0.46);
    const t = reduced ? 0.6 : now / 1000;
    a.pose(t, action);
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
    const paint = !reduced || !resting || u < 1;
    resting = u === 1;
    return paint;
  }
  show(kind);
  return {
    show,
    react: () => {
      response = performance.now();
      move();
    },
    dispose: stage.dispose,
  };
}
