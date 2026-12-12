import { T, vec, mesh, smooth, sin, cos, pi, mix, surface, canvasTexture } from './kit.js';
// Rounded cross sections follow the spine. Weights blend ribcage, neck and tail.
export function mantle(torso, neck, tail) {
  const stations = [
    [-2.094, 2.76, 1.002, 0.332, 0.34],
    [-2.041, 2.34, 0.811, 0.36, 0.355],
    [-1.986, 1.703, 0.638, 0.388, 0.397],
    [-1.852, 1.052, 0.403, 0.468, 0.464],
    [-1.643, 0.459, 0.192, 0.603, 0.572],
    [-1.213, 0.066, 0.06, 0.765, 0.744],
    [-0.659, -0.027, 0.018, 0.956, 0.923],
    [0, 0, 0, 1.023, 0.985],
    [0.714, 0.071, 0, 0.95, 0.87],
    [1.354, 0.124, 0.03, 0.688, 0.622],
    [1.908, 0.039, 0.06, 0.445, 0.409],
    [2.634, -0.181, 0.145, 0.332, 0.281],
    [3.469, -0.36, 0.443, 0.222, 0.198],
    [4.22, -0.277, 0.887, 0.129, 0.122],
    [4.613, -0.025, 1.096, 0.071, 0.075],
    [4.777, 0.156, 1.157, 0.006, 0.006],
  ];
  const path = new T.CatmullRomCurve3(
    stations.map((a) => vec(...a.slice(0, 3))),
    false,
    'catmullrom',
    0.5,
  );
  const profile = new T.SplineCurve(stations.map((a) => new T.Vector2(a[3], a[4])));
  const pos = [],
    uv = [],
    ix = [],
    N = 110,
    K = 48,
    o = vec(),
    n1 = vec(),
    n2 = vec();
  const spots = [
    [2.08, 1.914, 0.105, 0.132],
    [2.56, 1.882, 0.122, 0.112],
    [3.1, 1.898, 0.131, 0.14],
    [3.65, 1.863, 0.142, 0.124],
    [4.22, 1.731, 0.176, 0.163],
    [5.03, 1.46, 0.151, 0.139],
    [5.68, 1.23, 0.2, 0.164],
    [6.32, 1.065, 0.22, 0.144],
    [6.87, 0.882, 0.192, 0.143],
    [7.34, 1.08, 0.248, 0.186],
    [7.87, 0.866, 0.158, 0.12],
    [8.32, 1.113, 0.265, 0.199],
    [8.95, 1.139, 0.176, 0.142],
    [9.49, 1.17, 0.146, 0.181],
    [10.09, 1.232, 0.18, 0.186],
    [10.81, 1.173, 0.168, 0.214],
  ];
  for (let i = 0; i <= N; i++) {
    const u = i / N,
      c = path.getPoint(u),
      d = path.getTangent(u),
      r = profile.getPoint(u);
    n1.set(-d.y, d.x, 0).normalize();
    n2.crossVectors(d, n1).normalize();
    for (let j = 0; j <= K; j++) {
      const a = (j / K) * 2 * pi,
        k = i * (K + 1) + j,
        l = k + 1;
      o.copy(c)
        .addScaledVector(n1, r.x * cos(a))
        .addScaledVector(n2, r.y * sin(a));
      pos.push(o.x, o.y, o.z);
      uv.push(u, 1 - j / K);
      if (i < N && j < K) ix.push(k, l, k + K + 1, l, l + K + 1, k + K + 1);
    }
  }
  const g = surface(pos, ix, uv);
  const tex = canvasTexture(2048, 768, (ctx, w, h) => {
    const y = (a) => (a * h) / (pi * 2),
      x = (v) => (w * v) / 15;
    ctx.fillStyle = '#2bb6a3';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff0b8';
    ctx.beginPath();
    for (let i = 0; i <= 400; i++) {
      const v = (15 * i) / 400,
        u = smooth((v - 2.97) / 3.17);
      ctx.lineTo(x(v), y(mix(0.864, pi, u) - mix(0.627, 1.164, u)));
    }
    for (let i = 400; i >= 0; i--) {
      const v = (15 * i) / 400,
        u = smooth((v - 2.97) / 3.17);
      ctx.lineTo(x(v), y(mix(0.864, pi, u) + mix(0.627, 1.164, u)));
    }
    ctx.fill();
    ctx.fillStyle = '#6fd29d';
    for (const [b, angle, dx, da] of spots) {
      ctx.beginPath();
      ctx.ellipse(x(b), y(angle), x(dx), y(da), 0, 0, 2 * pi);
      ctx.fill();
    }
  });
  const m = mesh(torso, g, new T.MeshPhongMaterial({ map: tex, shininess: 19, specular: 0x0b2021 }));
  m.frustumCulled = false;
  const { position, normal } = g.attributes,
    old = normal.array.slice(),
    prev = vec(),
    p0 = vec();
  return () => {
    for (let i = 0; i <= N; i++) {
      const v = (15 * i) / N,
        w1 = smooth((5.689 - v) / 3.53),
        w2 = smooth((v - 8.16) / 3.39);
      if (!w1 && !w2) continue;
      const a = w1 ? neck : tail,
        w = w1 || w2;
      for (let j = 0; j <= K; j++) {
        const k = i * (K + 1) + j;
        prev.fromArray(pos, 3 * k);
        o.copy(prev).sub(a.position).applyQuaternion(a.quaternion).add(a.position);
        p0.lerpVectors(prev, o, w);
        position.setXYZ(k, p0.x, p0.y, p0.z);
        prev.fromArray(old, 3 * k);
        o.copy(prev).applyQuaternion(a.quaternion);
        p0.lerpVectors(prev, o, w).normalize();
        normal.setXYZ(k, p0.x, p0.y, p0.z);
      }
    }
    position.needsUpdate = normal.needsUpdate = true;
  };
}
