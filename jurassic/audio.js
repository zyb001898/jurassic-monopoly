const tones = {
  roll: [
    [330, 170, 0.055],
    [440, 210, 0.055],
    [515, 220, 0.08],
  ],
  step: [[295, 170, 0.055]],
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
    [704, 690, 0.21],
    [1045, 970, 0.12],
    [708, 685, 0.31],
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
export function soundBank() {
  let ctx,
    enabled = true;
  return {
    enable(v) {
      enabled = v;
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
    play(kind) {
      if (!enabled || !ctx || ctx.state !== 'running') return;
      let at = ctx.currentTime + 0.008;
      for (const [from, to, len] of tones[kind === 'shieldRent' ? 'guard' : kind] || []) {
        const osc = ctx.createOscillator(),
          gain = ctx.createGain();
        osc.type = ['bowl', 'coin', 'chirp'].includes(kind) ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(from, at);
        osc.frequency.exponentialRampToValueAtTime(to, at + len);
        gain.gain.setValueAtTime(0.001, at);
        gain.gain.exponentialRampToValueAtTime(kind === 'step' ? 0.028 : 0.105, at + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, at + len);
        osc.connect(gain).connect(ctx.destination);
        osc.start(at);
        osc.stop(at + len + 0.02);
        at += len + 0.025;
      }
    },
  };
}
