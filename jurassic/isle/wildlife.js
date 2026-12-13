import { T, world, vec, group, mark, sin, cos, smooth, clamp, ao, bake, mesh, surface } from './kit.js';
import { creature } from './fauna.js';
import { homes } from './landscape.js';
import { fronds, flowers } from './flora.js';

function wake(g) {
  // A broken pair of white ripples spreading over the sea, fixed to the water plane.
  const ripples = [];
  for (let i = 0; i < 4; i++) {
    const geom = new T.RingGeometry(0.975, 1, 39, 1, (i % 2) * Math.PI + 0.64, 2.047);
    const material = new T.MeshBasicMaterial({
      color: '#e8fffd',
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    });
    const q = mesh(g, geom, material);
    q.rotation.x = -Math.PI / 2;
    q.castShadow = q.receiveShadow = false;
    ripples.push(q);
  }
  return (t, baseY, x, z, lift) => {
    for (const [i, q] of ripples.entries()) {
      const phase = (0.41 * t + 0.25 * i) % 1;
      q.position.set(x - 0.54 * phase, 0.026 - baseY, z);
      q.scale.set(2.33 + 1.55 * phase, 0.72 + 1.09 * phase, 1);
      q.material.opacity = 0.661 * (1 - phase * phase) * smooth(phase * 7) * (0.84 + 0.2 * lift);
    }
  };
}

// A single stratified ledge with a horizontal, walkable crown. Keeping the
// top of the rock and both feet on the same plane also anchors their shadow.
export const LOOKOUT = 0.769;
export function lookoutRock() {
  const xyz = [],
    colors = [],
    ix = [],
    sides = 32;
  const profile = [
    [1.12, -0.143, '#8b402f'],
    [1, 0.108, '#a55539'],
    [0.918, 0.351, '#b96138'],
    [0.84, 0.379, '#ef9e5c'],
    [0.884, 0.416, '#ba5936'],
    [0.894, 0.468, '#95442f'],
    [0.981, 0.557, '#c56c3e'],
    [0.938, 0.682, '#d58046'],
    [0.816, 0.745, '#eda559'],
    [0.68, LOOKOUT, '#e59854'],
    [0.31, LOOKOUT, '#ce7c43'],
    [0, LOOKOUT, '#c5743e'],
  ];
  for (const [j, [scale, height, hue]] of profile.entries()) {
    const tone = new T.Color(hue);
    for (let i = 0; i < sides; i++) {
      const a = (i * 2 * Math.PI) / sides;
      const w = 0.077 * sin(a * 3 + height) + 0.08 * cos(6 * a + 0.454) + 0.045 * cos(9 * a - 3 * height);
      const radius = scale * (1 + w);
      const slope = j < 9 ? 0.04 * sin(3 * a + 0.461) + 0.087 * cos(a - 0.16) : 0;
      const edge = j < 9 ? slope * Math.min(1, (LOOKOUT - height) * 3.63) : 0;
      xyz.push(-0.087 + 1.43 * sin(a) * radius, height + edge, -0.539 + 0.862 * cos(a) * radius);
      const k = 1 + w + 0.063 * sin(11 * a + 0.624);
      colors.push(tone.r * k, tone.g * k, tone.b * k);
      const p = j * sides + i,
        q = j * sides + ((i + 1) % sides);
      if (j) ix.push(p - sides, q - sides, p, p, q - sides, q);
    }
  }
  return surface(xyz, ix, null, colors);
}

export function plantFeet(scale, bounds, height = 0) {
  return height - bounds.min.y * scale - 0.003;
}

function scoutingParty(g) {
  // Split levels and staggered signals keep all three silhouettes readable from the path.
  const ledge = group(g);
  mesh(ledge, lookoutRock(), '#fff');
  for (const [x, z, r] of [
    [-1.522, 0.183, 0.661],
    [1.7, -0.195, 0.577],
    [0.073, 0.876, 0.535],
    [-1.83, 1.2, 0.665],
    [1.59, 1.36, 0.631],
  ]) {
    fronds(ledge, x, 0, z, r, ['#498637', '#7fa631', '#899f3e', '#9dc54b'], 9);
  }
  flowers(ledge, 0.18, 0.023, 1.362, '#ffca61');
  bake(ledge);
  const pair = [
    [-1.127, 0.579, 0.439, -0.462],
    [1.468, 0.429, 0.467, -2.243],
  ].map(([x, z, s, yaw]) => {
    const q = group(g, x, 0, z);
    q.rotation.y = yaw;
    q.scale.setScalar(s);
    const scout = creature(q, 'raptor');
    q.position.y = plantFeet(s, scout.bounds);
    ao(q, -0.11, scout.bounds.min.y + 0.043, 0, 3.243, 1.862, 0.584);
    return scout;
  });
  return (t, delta, far) => {
    for (const [i, p] of pair.entries()) {
      const wait = delta - 0.38 - i * 0.419;
      const wave = signal(wait);
      p.pose(t + 2.63 + i * 0.882, wave, far);
      p.root.rotation.y = (i ? -1 : 1) * (0.046 * sin(1.622 * t + i * 0.823) + wave * 0.118);
    }
  };
}
const signal = (s) => smooth(s / 0.528) * (1 - smooth((s - 1.41) / 0.978));
function enclosure(h) {
  const { id, species, sea, air, x, y, z, a, size } = h;
  const root = mark(group(world, x, y, z), 'animal' + id);
  root.rotation.y = a;
  const body = group(root);
  body.scale.setScalar(size);
  const animal = creature(body, species.id);
  const pack = id === 13 ? scoutingParty(root) : null;
  if (pack) body.position.set(-0.087, 0, -0.539);
  const seaFoam = sea ? wake(root) : null;
  if (!sea && !air) {
    body.position.y = plantFeet(size, animal.bounds, pack ? LOOKOUT : 0);
    ao(body, -0.286, animal.bounds.min.y + 0.027, 0, 3.827, 2.047, 0.62);
    if (pack) ao(root, 0, 0.016, 0, 3.817, 2.78, 0.555);
  }
  // Don't let a swaying tail move the lens. The focus includes the space where the face will turn.
  const center = animal.bounds.getCenter(vec()),
    span = animal.bounds.getSize(vec());
  const focus = vec((center.x * 0.368 + 0.068) * size, center.y * size + 0.081, 0);
  if (pack) focus.set(0.02, 1.263, 0.145);
  if (sea) focus.y += 0.18;
  focus.applyAxisAngle(vec(0, 1, 0), a).add(root.position);
  let observed = -10;
  return {
    root,
    focus,
    id,
    distance: pack
      ? 7.85
      : air
        ? 10.27
        : Math.max(7.14, span.x * size * (sea ? 1.491 : 1.317), span.y * size * 2.59),
    yaw: a + (pack ? 0.304 : air ? 0.981 : sea ? 0.752 : id === 1 ? 0.461 : 0.621),
    tilt: air ? 0.163 : sea ? 0.417 : pack ? 0.332 : 0.267,
    react() {
      observed = performance.now() * 0.001;
    },
    update(t, camera, wanted, software) {
      const delta = t - observed;
      const wave = signal(delta);
      const d = camera.position.distanceTo(focus);
      const far = !wanted && d > (software ? 11.2 : 19.1);
      if (!root.visible) return;
      const beat = t + 0.781 * id;
      animal.pose(beat, wave, far);
      if (pack) pack(t, delta, far);
      if (sea) {
        // Rolling swim with a separate surfacing response. Keep the neck out of the water.
        const resting = sin(beat * 0.539);
        body.position.set(
          0.553 * sin(beat * 0.27),
          0.096 * resting + (id === 24 ? 0.277 : 0.396) * wave - 0.167 * (1 - resting),
          0.281 * cos(beat * 0.534),
        );
        body.rotation.set(
          0.064 * sin(beat * 1.84),
          0.162 * sin(beat * 0.464),
          0.071 * sin(beat * 1.264) + 0.132 * wave,
        );
        seaFoam(t, y, body.position.x, body.position.z, wave);
      } else if (air) {
        body.position.set(
          0.832 * sin(beat * 0.736),
          0.432 * sin(beat * 1.065) + 0.181 * wave,
          1.084 * cos(beat * 0.428),
        );
        body.rotation.set(
          0.211 * sin(beat * 0.648),
          0.408 * cos(beat * 0.483) + 0.37 * wave,
          0.086 * sin(beat * 1.371),
        );
      }
    },
  };
}

export function wildlife() {
  return new Map(homes.map((h) => [h.id, enclosure(h)]));
}
