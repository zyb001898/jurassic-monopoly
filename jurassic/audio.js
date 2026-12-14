import { KNOCKS, CHIRPS } from './isle/motion.js';
const tones = {
  roll: [
    [330, 170, 0.055],
    [440, 210, 0.055],
    [515, 220, 0.08],
  ],
  step: [[295, 170, 0.055]],
  dig: [
    [320, 76, 0.08],
    [460, 114, 0.11],
    [1080, 1240, 0.09],
    [1350, 1660, 0.23],
  ],
  coin: [
    [720, 760, 0.075],
    [950, 1120, 0.12],
  ],
  laugh: [
    [325, 192, 0.13],
    [384, 215, 0.14],
    [346, 164, 0.19],
  ],
  bowl: [
    [704, 690, 0.2],
    [1045, 970, 0.17],
    [708, 685, 0.22],
    [1253, 1193, 0.26],
  ],
  flight: [
    [449, 725, 0.092],
    [615, 916, 0.127],
    [811, 1275, 0.281],
  ],
  scout: [
    [867, 435, 0.069],
    [658, 903, 0.098],
    [746, 523, 0.081],
  ],
  trail: [
    [622, 652, 0.094],
    [790, 806, 0.127],
    [899, 1003, 0.189],
  ],
  bond: [
    [473, 469, 0.121],
    [568, 574, 0.104],
    [748, 814, 0.19],
    [987, 980, 0.332],
  ],
  blade: [
    [250, 1300, 0.15],
    [750, 450, 0.1],
  ],
  guard: [
    [165, 95, 0.2],
    [524, 410, 0.15],
  ],
  chirp: [
    [610, 940, 0.12],
    [490, 840, 0.12],
    [830, 570, 0.14],
    [735, 400, 0.19],
  ],
  cable: [
    [510, 755, 0.15],
    [760, 1010, 0.18],
  ],
  flip: [
    [355, 180, 0.065],
    [600, 860, 0.12],
  ],
};
// The live game and the offline model reel share the contact times.
export function scheduleCue(ctx, kind, start, pending = new Set()) {
  const notes = [];
  let at = start,
    beat = 0;
  for (const [from, to, len] of tones[kind === 'shieldRent' || kind === 'scale' ? 'guard' : kind] || []) {
    if (kind === 'bowl') at = start + KNOCKS[beat++];
    if (kind === 'chirp') at = start + CHIRPS[beat++];
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.type = ['bowl', 'coin', 'chirp'].includes(kind) ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + len);
    gain.gain.setValueAtTime(0.001, at);
    gain.gain.exponentialRampToValueAtTime(kind === 'step' ? 0.028 : 0.105, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, at + len);
    osc.connect(gain).connect(ctx.destination);
    pending.add(osc);
    notes.push(osc);
    osc.onended = () => pending.delete(osc);
    osc.start(at);
    osc.stop(at + len + 0.02);
    at += len + 0.025;
  }
  return notes;
}

export function soundBank() {
  let ctx,
    enabled = true;
  // A cue may contain notes that have not started yet. Silencing one
  // performance must leave unrelated sounds (e.g. the next step) alone.
  const pending = new Set();
  const silence = (notes) => {
    for (const osc of notes) {
      if (!pending.delete(osc)) continue;
      osc.disconnect();
      osc.stop();
    }
  };
  return {
    enable(v) {
      enabled = v;
      if (!v) silence(pending);
    },
    // Creating the context is allowed before a gesture; it stays suspended until unlock().
    prepare() {
      if (!enabled) return;
      try {
        ctx ??= new (window.AudioContext || window.webkitAudioContext)();
      } catch {}
    },
    unlock() {
      if (!enabled) return;
      try {
        ctx ??= new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      } catch {}
    },
    play(kind, delay = 0) {
      if (!enabled || !ctx || ctx.state !== 'running') return;
      const start = ctx.currentTime + 0.008 + delay;
      const notes = scheduleCue(ctx, kind, start, pending);
      return () => silence(notes);
    },
  };
}
