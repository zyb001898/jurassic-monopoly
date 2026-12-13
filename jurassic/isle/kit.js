import * as T from '../../dist/vendor/three.module.js';
import { RoundedBoxGeometry } from '../../dist/vendor/addons/geometries/RoundedBoxGeometry.js';
export { T };
export const pi = Math.PI,
  TAU = pi * 2,
  { sin, cos, pow, sqrt, abs, max, min } = Math;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
export const vec = (...v) => new T.Vector3(...v),
  mix = (a, b, k) => a + (b - a) * k;
let seed = 23751;
export const rand = (a = 0, b = 1) =>
  mix(a, b, (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
export const pick = (a) => a[Math.floor(rand(0, a.length))];
export const world = new T.Scene(),
  fixed = new T.Group(),
  distant = new T.Group();
world.add(fixed, distant);
export const motions = [],
  lamps = [],
  targets = [];
export function group(p = world, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  p.add(g);
  g.position.set(x, y, z);
  return g;
}
export function mark(o, action) {
  o.userData.action = action;
  targets.push(o);
  return o;
}
const cache = new Map(),
  mats = new Map();
function geo(k, f) {
  if (!cache.has(k)) cache.set(k, f());
  return cache.get(k);
}
function glaze(color, vertexColors = false) {
  const m = new T.MeshPhongMaterial({ color, vertexColors, shininess: 19, specular: 0x121112 });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   vec3 pW=cameraPosition-vViewPosition*mat3(viewMatrix);
   vec2 cell=floor(pW.xz*21.);
   float noise=fract(sin(dot(cell,vec2(71.12,19.733)))*405.71);
   float grain=sin(pW.x*154.)*cos(pW.y*185.+sin(pW.z*111.));
   diffuseColor.rgb*=(1.+.029*grain);
   if(pW.y>.21&&pW.y<.262&&diffuseColor.g>diffuseColor.r){
     float k=sin(pW.x*2.16+sin(pW.z*3.))*cos(pW.z*2.74-pW.x);
     diffuseColor.rgb*=.872+k*.104+.092*(noise-.5);
   }
   `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
   float rim=pow(1.0-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
   outgoingLight += (0.041+0.15*diffuseColor.rgb)*rim*max(0.,0.52+normal.y*0.43+normal.x*0.24);
   #include <opaque_fragment>`,
      );
  };
  m.userData.bake = true;
  return m;
}
export function mat(c) {
  if (c.isMaterial) return c;
  if (!mats.has(c)) mats.set(c, glaze(c));
  return mats.get(c);
}
export function mesh(p, geo, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new T.Mesh(geo, mat(c));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  p.add(m);
  return m;
}
export function ball(p, c, x, y, z, sx, sy = sx, sz = sx, n = 16) {
  return mesh(
    p,
    geo('s' + n, () => new T.SphereGeometry(1, n, Math.max(5, Math.ceil(n * 0.68)))),
    c,
    x,
    y,
    z,
    sx,
    sy,
    sz,
  );
}
export function cube(p, c, x, y, z, w, h, d, r = 0, n = 1) {
  const shape = r
    ? geo(
        ['b', w, h, d, n, r].join(':'),
        () => new RoundedBoxGeometry(w, h, d, n, Math.min(r, w / 2, h / 2, d / 2)),
      )
    : geo('b', () => new T.BoxGeometry());
  return r ? mesh(p, shape, c, x, y, z) : mesh(p, shape, c, x, y, z, w, h, d);
}
export function cyl(p, c, x, y, z, rt, rb, h, n = 16) {
  return mesh(
    p,
    geo(['c', rt, rb, n].join(':'), () => new T.CylinderGeometry(rt, rb, 1, n)),
    c,
    x,
    y,
    z,
    1,
    h,
    1,
  );
}
export function rod(p, c, a, b, r, rt = r, n = 10) {
  const A = vec(...a),
    B = vec(...b),
    d = B.clone().sub(A),
    m = A.lerp(B, 0.5);
  const o = cyl(p, c, m.x, m.y, m.z, rt, r, d.length(), n);
  o.quaternion.setFromUnitVectors(vec(0, 1, 0), d.normalize());
  return o;
}
export function torus(p, c, x, y, z, r, t, n = 32) {
  return mesh(
    p,
    geo('t' + [r, t, n].join(':'), () => new T.TorusGeometry(r, t, 8, n)),
    c,
    x,
    y,
    z,
  );
}
export function ring(p, c, x, y, z, r, t, n = 32) {
  const m = torus(p, c, x, y, z, r, t, n);
  m.rotation.x = pi / 2;
  return m;
}
export function surface(v, ix, uv, col) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setIndex(ix);
  if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (col) g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
export function pipe(p, c, pts, r, n = 18, sides = 9) {
  const path = new T.CatmullRomCurve3(
    pts.map((v) => vec(...v)),
    false,
    'catmullrom',
    0.5,
  );
  if (typeof r === 'number') return mesh(p, new T.TubeGeometry(path, n, r, sides, false), c);
  const arr = [],
    ix = [],
    frames = path.computeFrenetFrames(n, false);
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      mid = path.getPointAt(t),
      u = path.getUtoTmapping(t) * (r.length - 1),
      j = min(r.length - 2, Math.floor(u)),
      radius = mix(r[j], r[j + 1], u - j);
    for (let k = 0; k < sides; k++) {
      const a = (TAU * k) / sides,
        h = i * sides + k,
        l = i * sides + ((k + 1) % sides);
      const q = mid
        .clone()
        .addScaledVector(frames.normals[i], cos(a) * radius)
        .addScaledVector(frames.binormals[i], sin(a) * radius);
      arr.push(...q.toArray());
      if (i < n) ix.push(h, l, h + sides, l, l + sides, h + sides);
    }
  }
  return mesh(p, surface(arr, ix), c);
}
export function lathe(p, c, pts, x = 0, y = 0, z = 0, n = 32) {
  const path = new T.SplineCurve(pts.map(([a, b]) => new T.Vector2(a, b)));
  return mesh(p, new T.LatheGeometry(path.getPoints(4 * pts.length), n), c, x, y, z);
}
export function canvasTexture(w, h, draw) {
  const b = document.createElement('canvas');
  b.width = w;
  b.height = h;
  draw(b.getContext('2d'), w, h);
  const t = new T.CanvasTexture(b);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function paintText(ctx, W, H, text, ink, size) {
  ctx.clearRect(0, 0, W, H);
  ctx.font = '900 ' + size + 'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(29,23,19,.44)';
  ctx.fillText(text, W / 2, H * 0.52, W * 0.95);
  ctx.fillStyle = ink;
  ctx.fillText(text, W / 2, H * 0.48, W * 0.95);
}
// A live rent board reuses its canvas and GPU texture as the market moves.
export function repaintPlaque(label, text, ink, size) {
  const texture = label.material.map;
  const canvas = texture.image;
  paintText(canvas.getContext('2d'), canvas.width, canvas.height, text, ink, size);
  texture.needsUpdate = true;
}
export function plaque(p, text, x, y, z, w, h, ink = '#ffecaf', size = 110) {
  const tex = canvasTexture(Math.round((180 * w) / h), 180, (ctx, W, H) => {
    paintText(ctx, W, H, text, ink, size);
  });
  const o = mesh(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
    x,
    y,
    z,
  );
  o.castShadow = o.receiveShadow = false;
  return o;
}
let soft;
export function gradient() {
  return (soft ??= canvasTexture(96, 96, (ctx, w) => {
    let g = ctx.createRadialGradient(48, 48, 1, 48, 48, 47);
    for (const [k, a] of [
      [0, 1],
      [0.22, 0.78],
      [0.55, 0.28],
      [0.88, 0.03],
      [1, 0],
    ])
      g.addColorStop(k, 'rgba(255,255,255,' + a + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  }));
}
export function ao(p, x, y, z, w, d, alpha = 0.38) {
  const m = new T.MeshBasicMaterial({
    map: gradient(),
    color: 0x2b130c,
    depthWrite: false,
    transparent: true,
    opacity: alpha,
  });
  const o = mesh(
    p,
    geo('aoplane', () => new T.PlaneGeometry()),
    m,
    x,
    y,
    z,
    w,
    d,
    1,
  );
  o.castShadow = o.receiveShadow = false;
  o.rotation.x = -pi / 2;
  o.renderOrder = 1;
  return o;
}
export function glow(p, x, y, z, size, color = '#ffbf4c', strength = 1) {
  const g = new T.Sprite(
    new T.SpriteMaterial({
      map: gradient(),
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
    }),
  );
  g.position.set(x, y, z);
  g.scale.set(size, size, 1);
  p.add(g);
  g.renderOrder = 4;
  lamps.push({ g, strength });
  return g;
}
export function luminous(c = '#ffcd55', night = '#fff1a0', day = 0.12) {
  const mat = new T.MeshPhongMaterial({ color: c, emissive: night, emissiveIntensity: day, shininess: 32 });
  lamps.push({ mat, day });
  return mat;
}
// A facade is one draw call even if it has dozens of windows. Only its
// pane vertices pick up the amber night light. There is no per-lot lamp
// subscription to release on sale.
export const windowLight = { value: 0 };
export function windowGlass(color, gain = 1) {
  const glass = glaze(color);
  glass.userData.windowGlow = gain;
  return glass;
}
function lightPanes(material) {
  const original = material.onBeforeCompile;
  material.customProgramCacheKey = () => 'park-lit-windows-v1';
  material.onBeforeCompile = (shader) => {
    original(shader);
    shader.uniforms.evening = windowLight;
    shader.vertexShader =
      'attribute float pane; varying float warm;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n warm=pane;');
    shader.fragmentShader =
      'uniform float evening; varying float warm;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(1.0,0.447,0.109)*warm*evening;',
      );
  };
}
// Freeze rigid pieces into one mesh in parent space. Animated joints are left intact.
export function bake(root, shadow = true, skip = new Set()) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    items = [];
  let nv = 0,
    ni = 0;
  function walk(o) {
    if (skip.has(o)) return;
    if (o.isMesh && o.material.userData.bake) {
      items.push(o);
      nv += o.geometry.attributes.position.count;
      ni += o.geometry.index?.count ?? o.geometry.attributes.position.count;
    }
    for (const n of o.children) walk(n);
  }
  walk(root);
  if (!items.length) return;
  const panes = items.some((o) => o.material.userData.windowGlow) ? new Float32Array(nv) : null;
  const xyz = new Float32Array(nv * 3),
    nor = new Float32Array(nv * 3),
    rgb = new Float32Array(nv * 3),
    idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let vo = 0,
    io = 0;
  const point = vec(),
    matrix = new T.Matrix4(),
    normal = new T.Matrix3();
  for (const el of items) {
    const g = el.geometry,
      src = g.attributes.position,
      ns = g.attributes.normal,
      cv = g.attributes.color,
      c = el.material.color;
    if (panes && el.material.userData.windowGlow)
      panes.fill(el.material.userData.windowGlow, vo, vo + src.count);
    matrix.multiplyMatrices(inv, el.matrixWorld);
    normal.getNormalMatrix(matrix);
    for (let j = 0; j < src.count; j++) {
      let k = (vo + j) * 3;
      point.fromBufferAttribute(src, j).applyMatrix4(matrix).toArray(xyz, k);
      point.fromBufferAttribute(ns, j).applyNormalMatrix(normal).toArray(nor, k);
      const gain = 1 + 0.045 * Math.min(point.y, 3);
      rgb[k] = c.r * gain * (cv ? cv.getX(j) : 1);
      rgb[k + 1] = c.g * gain * (cv ? cv.getY(j) : 1);
      rgb[k + 2] = c.b * gain * (cv ? cv.getZ(j) : 1);
    }
    if (g.index) for (let j = 0; j < g.index.count; j++) idx[io++] = vo + g.index.getX(j);
    else for (let j = 0; j < src.count; j++) idx[io++] = vo + j;
    vo += src.count;
    el.removeFromParent();
  }
  const g = new T.BufferGeometry();
  for (const [a, b] of [
    ['position', xyz],
    ['normal', nor],
    ['color', rgb],
  ])
    g.setAttribute(a, new T.BufferAttribute(b, 3));
  g.setIndex(new T.BufferAttribute(idx, 1));
  const m = mesh(root, g, glaze(0xffffff, true));
  m.castShadow = m.receiveShadow = shadow;
  m.material.userData.bake = false;
  if (panes) {
    g.setAttribute('pane', new T.BufferAttribute(panes, 1));
    lightPanes(m.material);
  }
  return m;
}
