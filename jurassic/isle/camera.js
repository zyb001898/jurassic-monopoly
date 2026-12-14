import { T, world, vec, clamp, sin, cos, mix, pi } from './kit.js';
import { places as route, diff, radial, bearing, point } from './route.js';
// Interpolate on a cylinder. A focus change between sectors never takes a shortcut through the volcano.
export function createRig(host, animals, reduced) {
  const lens = new T.PerspectiveCamera(36, 1, 0.21, 134);
  const aim = vec(),
    offset = vec();
  let target = 'wide',
    id = 0,
    zoom = 1,
    drag = 0,
    tip = 0,
    azimuth = 0,
    rad = 0,
    lift = 1,
    range = 63,
    pitch = 0.913,
    first = true;
  let offsetX = 0,
    offsetY = 0,
    heading = -0.1,
    held;
  function view(next, at = 0, reset = true) {
    if (reset) {
      zoom = 1;
      drag = 0;
      tip = 0;
    }
    target = next;
    id = at;
    host.dataset.camera = next;
    host.dataset.focus = String(at);
    host.dataset.detail = next === 'wide' ? 'overview' : 'near';
  }
  // Capture the interpolated view, even halfway through a hop or a cut-in.
  // Further gestures orbit this point instead of reading the moving token.
  function hold() {
    if (!['travel', 'portrait', 'player', 'junction'].includes(target)) return;
    held = { aim: aim.clone(), heading, pitch, range, fov: lens.fov };
    view('manual', id);
  }
  const move = (dx, dy) => {
    drag -= dx * 0.0052;
    tip = clamp(tip + dy * 0.0037, -0.58, 0.62);
  };
  const magnify = (k) => {
    zoom = clamp(zoom * k, target === 'wide' ? 0.78 : 0.6, target === 'wide' ? 3.3 : 1.62);
    host.dataset.detail = target === 'wide' && zoom < 1.08 ? 'overview' : 'near';
  };
  function frame(delta, lead, dice) {
    const ratio = lens.aspect,
      port = ratio < 0.9,
      wide = target === 'wide',
      zone = target === 'zone',
      moving = target === 'travel',
      tile = route[id] || route[0];
    let fov = port ? 46 : 34,
      at = vec(tile.x, tile.y + 1.79, tile.z),
      yaw = tile.a,
      tilt = 0.316,
      dist = port ? 13.5 : 12.12;
    let dx = 0,
      dy = 0;
    if (target === 'manual') {
      at.copy(held.aim);
      yaw = held.heading;
      tilt = held.pitch;
      dist = held.range;
      fov = held.fov;
    } else if (target === 'festival') {
      // Leave room for high-flying visitors and the two trails of sparks.
      yaw = -0.033;
      tilt = port ? 0.47 : 0.173;
      fov = port ? 49 : 36;
      dist = Math.max(19.65, 31.7 / ratio) / Math.tan((fov * pi) / 360) + 5.5;
      at.set(0, 7.31, 0);
    } else if (wide) {
      // Fit both the shore and the highest point in the useful space between controls.
      yaw = -0.032;
      fov = port ? 50 : 36;
      tilt = port ? 1.047 : 0.83;
      let half = Math.max(25.65, 31.52 / ratio);
      dist = half / Math.tan((fov * pi) / 360) + 4.8;
      at.set(0, port ? -1.92 : -0.56, 0);
    } else if (zone) {
      const i = tile.group * 6 + [2.5, 2.42, 2.02, 1.904, 1.957, 2.5][tile.group],
        [x, z] = radial(i, 18.89);
      at.set(x, tile.y + 1.72, z);
      yaw = bearing(i);
      tilt = port ? 0.55 : 0.458;
      dist = port ? 20.21 : Math.max(20.53, 37.75 / ratio);
      if (port) {
        at.lerp(vec(tile.x, tile.y + 1.36, tile.z), 0.796);
        yaw = tile.a;
      }
    } else if (target === 'build') {
      const [x, z] = point(id, -tile.width * 0.021, 0.057);
      at.set(x, tile.y + 1.674, z);
      yaw = tile.a - 0.239;
      tilt = 0.26;
      dist = port ? Math.max(7.3, 6.122 / ratio) : Math.max(8.12, 8.97 / ratio);
    } else if (target === 'junction') {
      const choices = tile.next.map((key) => route[key]);
      const mid = vec();
      for (const t of choices) mid.add(vec(t.x, t.y + 0.96, t.z));
      mid.divideScalar(choices.length);
      yaw = Math.atan2(at.x - mid.x, at.z - mid.z);
      at.lerp(mid, 0.61);
      tilt = 0.817;
      dist = Math.max(port ? 15.92 : 14.25, 11 / ratio);
    } else if (target === 'animal') {
      const animal = animals.get(id);
      if (animal) {
        at.copy(animal.focus);
        yaw = animal.yaw;
        dist = animal.distance * Math.max(1, 1.16 / ratio) * (port ? 0.817 : 1);
        tilt = animal.tilt;
      }
    } else if (target === 'portrait' || target === 'player' || moving) {
      at.copy(lead.g.position);
      at.y += 0.978 + 0.267 * (lead.jump || 0);
      yaw = Math.atan2(at.x / 1.199, at.z / 0.856);
      if (moving) {
        const multi = lead.crowd > 1;
        dist = port ? 11.86 : multi ? 10.882 : 10.72;
        tilt = tile.stop ? 0.551 : 0.397;
        at.y -= 0.051;
        if (dice) {
          dx = port ? 0 : -0.238;
          dy = port ? 0.193 : 0.018;
          dist *= 1.037;
        }
      } else {
        dist = port ? 7.516 : 6.693;
        tilt = tile.stop ? 0.32 : 0.218;
        yaw -= 0.098;
        at.y += 0.162;
      }
    } else {
      tilt = tile.stop ? 0.593 : 0.389;
      at.x -= sin(yaw) * 1.141;
      at.z -= cos(yaw) * 1.141;
      at.y += 0.116;
    }
    const factor = (r) => (first || reduced ? 1 : 1 - Math.exp(-delta * r));
    const k = factor(moving ? 12.4 : 5.8),
      follow = factor(moving ? 16 : 6.4),
      goalRadius = Math.hypot(at.x, at.z);
    const aimed = goalRadius < 0.001 ? azimuth : Math.atan2(at.x, at.z);
    if (rad < 0.05) azimuth = aimed;
    azimuth += diff(aimed, azimuth, pi * 2) * follow;
    rad = mix(rad, goalRadius, follow);
    lift = mix(lift, at.y, follow);
    aim.set(rad * sin(azimuth), lift, rad * cos(azimuth));
    const newHeading = yaw + drag;
    heading += diff(newHeading, heading, pi * 2) * k;
    const targetPitch = clamp(tilt + tip, wide ? 0.28 : 0.071, 1.344);
    pitch = mix(pitch, targetPitch, k);
    range = mix(range, dist / zoom, factor(moving ? 6.7 : 5.99));
    lens.fov = mix(lens.fov, fov, k);
    offsetX = mix(offsetX, dx, k);
    offsetY = mix(offsetY, dy, k);
    offset.set(sin(heading) * cos(pitch), sin(pitch), cos(heading) * cos(pitch)).multiplyScalar(range);
    lens.position.copy(aim).add(offset);
    lens.lookAt(aim);
    // The high portrait overview must include the water beyond the far shore, even when zoomed out.
    lens.far = Math.max(134, range * 2.8);
    lens.updateProjectionMatrix();
    lens.projectionMatrix.elements[8] = offsetX * 2;
    lens.projectionMatrix.elements[9] = offsetY * 2;
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
    lens.updateMatrixWorld();
    const far = clamp((range - 18) / 27);
    world.fog.near = range + mix(4.45, 11.5, far);
    world.fog.far = world.fog.near + mix(22.6, 31, far);
    first = false;
    return { range, heading, aim, wide };
  }
  return {
    lens,
    view,
    hold,
    move,
    magnify,
    frame,
    get mode() {
      return target;
    },
    get focus() {
      return id;
    },
    snap() {
      first = true;
    },
  };
}
