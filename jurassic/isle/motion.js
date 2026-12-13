// Timing from the supplied 8.38 s reference. Each response starts with the
// hands moving in, follows one characteristic laugh, then eases back to idle.
// seconds, torso pitch, jaw, sideways lean, hand pressure, eyelid
const beats = [
  [0, 0.25, 0.62, 0.015, 0.66, 0.98],
  [0.19, 0.492, 0.579, 0.081, 0.74, 1],
  [0.39, 0.795, 0.501, 0.147, 0.898, 1],
  [0.506, 0.666, 0.661, 0.133, 0.862, 1],
  [0.673, 0.306, 0.829, 0.053, 0.767, 0.986],
  [0.836, 0.657, 0.713, 0.162, 0.85, 1],
  [1.009, 0.848, 0.654, 0.21, 0.916, 1],
  [1.171, 0.782, 0.732, 0.186, 0.876, 1],
  [1.403, 1, 0.781, 0.257, 1, 1],
  [1.552, 0.936, 0.747, 0.213, 0.978, 1],
  [1.714, 0.697, 0.815, 0.121, 0.89, 1],
  [1.933, 0.988, 0.719, 0.259, 1, 1],
  [2.069, 0.845, 0.396, 0.191, 0.984, 1],
  [2.251, 0.711, 0.334, 0.143, 0.947, 0.952],
  [2.356, 0.688, 0.308, 0.151, 0.921, 0.928],
  [2.5, 0.352, 0.604, 0.096, 0.863, 0.951],
  [2.69, -0.2, 1, -0.09, 0.756, 0.979],
  [2.879, -0.621, 0.967, -0.152, 0.596, 1],
  [3.01, -0.656, 0.898, -0.163, 0.549, 0.904],
  [3.162, -0.586, 0.525, -0.105, 0.491, 0.32],
  [3.286, -0.54, 0.092, -0.081, 0.488, 0.061],
  [3.411, -0.36, 0.318, -0.046, 0.553, 0.291],
  [3.572, 0.25, 0.62, 0.015, 0.66, 0.98],
];
import { clamp, smooth, sin, cos, pi, mix } from './kit.js';
export const LAUGH_TIME = 4.135;
export const SKILL_TIME = 2.069;
export const TOSS = { start: 0.446, catch: 1.389, rise: 0.398 };
export const CHIRPS = [0.062, TOSS.start, (TOSS.start + TOSS.catch) / 2, TOSS.catch];

// The offset is shared with Web Audio, the portrait camera and the
// movement scheduler. An on-lap skill starts once both feet have landed.
export function shotTiming(kind, walkingMs = 0) {
  const duration = {
    laugh: LAUGH_TIME * 1000,
    bowl: SKILL_TIME * 1000,
    chirp: SKILL_TIME * 1000,
    shieldRent: SKILL_TIME * 1000,
    bond: 1380,
    badge: SKILL_TIME * 1000,
  }[kind];
  if (!duration) return null;
  const lead = walkingMs ? walkingMs + 128 : kind === 'laugh' ? 240 : 80;
  return { lead, duration, total: lead + duration + 80 };
}
export const KNOCKS = [0, 1, 2, 3].map((i) => 0.374 + (0.5 + 2 * i) / 6.172);
export function tapPressure(elapsed) {
  if (elapsed < KNOCKS[0] - 1 / 12.344 || elapsed > KNOCKS[3] + 1 / 12.344) return 0;
  return Math.max(0, cos((elapsed - KNOCKS[0]) * pi * 6.172)) ** 2;
}

export function laughPose(seconds) {
  const amp = smooth(seconds / 0.239) * smooth((LAUGH_TIME - seconds) / 0.344);
  const t = clamp(seconds - 0.226, 0, 3.572);
  let j = 1;
  while (beats[j][0] < t) j++;
  // Cubic interpolation preserves the small rebounds between the three deep bows.
  const a = beats[Math.max(0, j - 2)],
    b = beats[j - 1],
    c = beats[j],
    d = beats[Math.min(beats.length - 1, j + 1)];
  const u = (t - b[0]) / (c[0] - b[0]);
  const at = (k) => {
    const m = (c[k] - a[k]) * 0.5,
      n = (d[k] - b[k]) * 0.5;
    return amp * (b[k] + u * (m + u * (3 * (c[k] - b[k]) - 2 * m - n + u * (2 * (b[k] - c[k]) + m + n))));
  };
  return { amp, bend: at(1), jaw: clamp(at(2)), lean: at(3), hold: clamp(at(4)), squint: clamp(at(5)) };
}

// A planted foot travels backwards in local space at the character's forward speed.
// During swing the foot lifts off heel first, then lands toes last.
export function gait(phase, stride, side, weight) {
  const t = (((phase + side * 0.5) % 1) + 1) % 1;
  const swing = t > 0.5;
  const u = 2 * t - 1;
  const z = swing ? mix(-0.25, 0.25, smooth(u)) : 0.25 - t;
  const lift = swing ? sin(pi * u) ** 1.4 : 0;
  return {
    z: z * stride * weight,
    lift: 0.174 * lift * weight,
    ankle: swing ? sin(2 * pi * u) * 0.224 * weight : 0,
    arm: cos(2 * pi * t) * weight,
  };
}

export function performancePose({
  time,
  phase = 0,
  stride = 1.19,
  weight = 0,
  lookUp = 0,
  kind,
  face = 6,
  elapsed = -1,
  still = false,
  index = 0,
}) {
  const t = still ? 1.115 : time + index * 0.683;
  const laugh = laughPose(kind === 'laugh' ? elapsed : -1);
  const u = clamp(elapsed / SKILL_TIME),
    act = kind === 'laugh' ? 0 : smooth(u / 0.216) * smooth((1 - u) / 0.296);
  const step = sin(phase * 2 * pi) * weight;
  const blink = smooth(1 - Math.abs(((t + index * 0.883) % 4.047) - 0.642) / 0.116);
  return {
    t,
    phase,
    stride,
    lookUp,
    walk: weight,
    step,
    act,
    u,
    kind,
    face,
    elapsed,
    blink,
    laugh,
    still,
    bounce: Math.abs(step) * 0.073,
    feet: [gait(phase, stride, 0, weight), gait(phase, stride, 1, weight)],
  };
}
