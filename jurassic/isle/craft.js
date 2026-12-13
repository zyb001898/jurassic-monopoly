import {
  T,
  TAU,
  pi,
  mesh,
  group,
  sin,
  cos,
  vec,
  surface,
  mix,
  clamp,
  smooth,
  ball,
  pipe,
  bake,
} from './kit.js';

export const cream = '#fff2d2',
  sun = '#ffc72e',
  mitt = '#805235',
  iris = '#22202b',
  rose = '#fb8579';
const v = vec(),
  mat = new T.Matrix4();

// Sections are [height, half-width, half-depth, forward offset, side offset].
// Interpolate the section itself, then revolve it. No seam at the back.
export function loft(parent, rows, paint, { sides = 40, steps = 4, flute = () => 1 } = {}) {
  const rings = [],
    vs = [],
    ix = [],
    colors = [];
  const n = steps * (rows.length - 1),
    vertex = new T.Color();
  function section(i) {
    const u = i / steps,
      k = Math.min(Math.floor(u), rows.length - 2),
      t = u - k;
    const f = (r, j) => rows[Math.max(0, Math.min(r, rows.length - 1))][j] || 0;
    const segment = (i) => Math.hypot(...[0, 1, 2, 3, 4].map((j) => f(i + 1, j) - f(i, j)));
    const values = [],
      dt = segment(k),
      previous = segment(k - 1),
      next = segment(k + 1);
    for (let j = 0; j <= 4; j++) {
      const a = f(k - 1, j),
        b = f(k, j),
        c = f(k + 1, j),
        d = f(k + 2, j);
      let m = ((c - a) * dt) / (dt + previous),
        h = ((d - b) * dt) / (dt + next);
      if (j === 0) {
        m = k === 0 ? 0 : Math.min(m, 2.41 * (c - b));
        h = k === rows.length - 2 ? 0 : Math.min(h, 2.41 * (c - b));
      }
      const value = b + t * (m + t * (3 * (c - b) - 2 * m - h + t * (2 * (b - c) + m + h)));
      values.push(j > 0 && j < 3 ? Math.max(0.0002, value) : value);
    }
    return values;
  }
  for (let i = 0; i <= n; i++) {
    const row = section(i);
    rings.push(row);
    const [y, rx, rz, z0, x0] = row;
    for (let j = 0; j < sides; j++) {
      const a = (TAU * j) / sides;
      const gain = flute(a, i / n);
      const x = x0 + rx * sin(a) * gain,
        z = z0 + rz * cos(a) * gain;
      vs.push(x, y, z);
      if (typeof paint === 'function') paint(vertex, x, y, z, a, i / n);
      else vertex.set(paint);
      colors.push(vertex.r, vertex.g, vertex.b);
      const index = i * sides + j,
        next = i * sides + ((j + 1) % sides);
      if (i) ix.push(index - sides, next - sides, index, index, next - sides, next);
    }
  }
  const geo = surface(vs, ix, null, colors);
  const material = new T.MeshPhongMaterial({ vertexColors: true, shininess: 28, specular: 0x171419 });
  const body = mesh(parent, geo, material);
  function front(x, y) {
    let lo = 0,
      hi = n;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (rings[m][0] < y) lo = m;
      else hi = m;
    }
    const row = rings[lo],
      next = rings[hi];
    const t = clamp((y - row[0]) / (next[0] - row[0] || 1));
    const component = (k) => mix(row[k], next[k], t);
    const a = clamp((x - component(4)) / component(1), -1, 1);
    return component(3) + component(2) * Math.sqrt(1 - a * a);
  }
  return { body, front };
}

export function hinge(parent, x, y, z) {
  const joint = group(parent, x, y, z);
  const content = group(joint, -x, -y, -z);
  return { joint, content };
}

// Bend a continuous neck into the local frame of the face. Rest-space coordinates
// stay in a separate immutable attribute for the shape of the open mouth.
export function softNeck(body, pivot, bottom, top) {
  const geo = body.geometry,
    pos = geo.attributes.position,
    nor = geo.attributes.normal;
  const home = pos.clone(),
    norm = nor.clone();
  const weights = new Float32Array(home.count);
  const rest = vec(),
    move = vec(),
    from = vec(0, pivot, 0);
  for (let i = 0; i < home.count; i++) weights[i] = smooth((home.getY(i) - bottom) / (top - bottom));
  geo.setAttribute('rest', home);
  geo.computeBoundingSphere();
  geo.boundingSphere.radius += 0.389;
  return (rotation) => {
    mat.makeRotationFromEuler(rotation);
    for (let i = 0; i < home.count; i++) {
      const w = weights[i];
      if (!w) continue;
      rest.fromBufferAttribute(home, i);
      move.copy(rest).sub(from).applyMatrix4(mat).add(from);
      v.copy(rest).lerp(move, w);
      pos.setXYZ(i, v.x, v.y, v.z);
      rest.fromBufferAttribute(norm, i);
      move.copy(rest).transformDirection(mat);
      v.copy(rest).lerp(move, w).normalize();
      nor.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = nor.needsUpdate = true;
  };
}

const sloe = new T.MeshPhongMaterial({ color: '#201a25', specular: 0x635362, shininess: 67 });
const white = new T.MeshBasicMaterial({ color: '#fffef5' });
export function buttonEye(parent, x, y, z, r, side, tint = '#55793a') {
  const g = group(parent, x, y, z);
  g.rotation.y = side * 0.428;
  ball(g, '#563829', 0, 0, -0.009, 1.13 * r, 1.18 * r, 0.63 * r, 20);
  ball(g, tint, 0, 0, 0, r * 1.093, r * 1.132, r * 0.714, 20);
  ball(g, sloe, 0, -0.007 * r, 0.374 * r, 0.796 * r, 0.871 * r, 0.591 * r, 20);
  ball(g, white, -0.259 * r, 0.362 * r, 0.907 * r, 0.216 * r, 0.239 * r, 0.108 * r, 10).castShadow = false;
  ball(g, white, 0.294 * r, -0.299 * r, 0.904 * r, 0.098 * r, 0.099 * r, 0.069 * r, 8).castShadow = false;
  bake(g);
  return g;
}

// Per-frame geometry for a patch over a curved parametric region.
function patch(parent, color, w, h) {
  const vertices = new Float32Array((w + 1) * (h + 1) * 3),
    tri = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const j = y * (w + 1) + x;
      tri.push(j, j + 1, j + w + 1, j + 1, j + w + 2, j + w + 1);
    }
  const geo = surface(vertices, tri),
    position = geo.attributes.position;
  const obj = mesh(parent, geo, color);
  obj.frustumCulled = false;
  obj.castShadow = false;
  return {
    obj,
    redraw(fn) {
      let i = 0;
      for (let y = 0; y <= h; y++)
        for (let x = 0; x <= w; x++) {
          const a = fn(x / w, y / h);
          position.setXYZ(i++, a[0], a[1], a[2]);
        }
      position.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}

function mouth(parent, skin, front, center, width) {
  const hole = { value: new T.Vector4() };
  const material = skin.material;
  // Cut out a curved oval in the actual face. The cavity, tongue and teeth are
  // behind that rim, including during changes in pitch and when viewed in profile.
  const prior = material.onBeforeCompile;
  material.onBeforeCompile = (shader) => {
    prior.call(material, shader);
    const hasRest = skin.geometry.hasAttribute('rest');
    shader.uniforms.lips = hole;
    shader.vertexShader =
      'varying vec3 vOriginal;' +
      (hasRest ? 'attribute vec3 rest;' : '') +
      '\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vOriginal=' + (hasRest ? 'rest' : 'position') + ';',
      );
    shader.fragmentShader =
      'varying vec3 vOriginal;uniform vec4 lips;' +
      '\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float x=vOriginal.x/lips.x;
        float h=(vOriginal.y-lips.y-lips.w*x*x)/lips.z;
        float r=x*x+h*h;
        if(vOriginal.z>0.0 && r<1.)discard;
        if(vOriginal.z>0.0)diffuseColor.rgb*=1.-.13*(1.-smoothstep(1.,1.32,r));
      `,
      );
  };
  material.customProgramCacheKey = () =>
    'milk-mouth-' + (skin.geometry.hasAttribute('rest') ? 1 : 0) + (material.name || '');
  const interior = patch(parent, '#4c2230', 34, 13),
    tongue = patch(parent, rose, 25, 5);
  const topTeeth = patch(parent, '#fffbea', 51, 5);
  const lip = patch(parent, '#713830', 32, 1);
  const dim = width / 0.224;
  let saved = -100;
  return (amplitude) => {
    const open = clamp(amplitude);
    if (Math.abs(saved - open) < 0.003) return;
    saved = open;
    const half = width * mix(0.555, 1, open),
      h = dim * (0.012 + 0.122 * open);
    const cy = center - 0.052 * dim * open,
      curve = dim * (0.021 + 0.021 * open);
    hole.value.set(half, cy, h, curve);
    const profile = (u, b, depth) => {
      const x = half * u,
        y = cy + curve * u * u + b * h;
      return [x, y, front(x, y) + depth * dim];
    };
    const arc = (u) => Math.sqrt(Math.max(0, 1 - u * u));
    interior.redraw((s, t) => {
      const u = 2 * s - 1,
        b = (2 * t - 1) * arc(u);
      return profile(u, b, 0.004 - open * 0.122 * (1 - u * u - b * b));
    });
    tongue.obj.visible = topTeeth.obj.visible = open > 0.163;
    if (open > 0.163) {
      tongue.redraw((s, t) => {
        const u = (s * 2 - 1) * 0.768;
        const b = -arc(u) + 0.646 * arc(u / 0.768) * t;
        return profile(u, b, 0.003 - 0.066 * open * (1 - u * u - b * b));
      });
      topTeeth.redraw((s, t) => {
        const u = (s * 2 - 1) * 0.894;
        const k = 1 - (2 * ((s * 7) % 1) - 1) ** 2;
        const b = arc(u) * (1 - (0.203 + 0.104 * k) * (1 - t));
        return profile(u, b, 0.003 - 0.038 * open * (1 - u * u - b * b));
      });
    }
    lip.redraw((s, t) => {
      const u = s * 2 - 1,
        b = arc(u);
      return profile(u, b + t * 0.087, 0.004);
    });
  };
}

export function expression(parent, shape, { eyes, mouthY, mouthWidth = 0.218, blush = true }) {
  const [x, y, r] = eyes,
    { front, body } = shape;
  const lids = [],
    eyesOpen = [];
  for (const sign of [-1, 1]) {
    const eye = buttonEye(parent, x * sign, y, front(x * sign, y), r, sign);
    const lid = group(parent);
    const stroke = [];
    for (let i = -3; i <= 3; i++) {
      const u = i / 3,
        px = (x + r * u) * sign,
        py = y + r * (0.343 - 0.543 * u * u);
      stroke.push([px, py, front(px, py) + 0.01]);
    }
    pipe(lid, '#432936', stroke, [0.009, 0.015, 0.018, 0.018, 0.018, 0.015, 0.009], 19, 8);
    for (const s of [-1, 1]) {
      const pts = [];
      for (const u of [-1, 0, 1]) {
        const px = (x + (0.716 + s * 0.232 + 0.081 * u) * r) * sign,
          py = y - 0.098 + u * 0.017;
        pts.push([px, py, front(px, py) + 0.005]);
      }
      if (blush) pipe(lid, '#ec7d49', pts, 0.009, 5, 6);
    }
    bake(lid, false);
    eyesOpen.push(eye);
    lids.push(lid);
  }
  const smile = mouth(parent, body, front, mouthY, mouthWidth);
  return ({ blink, laugh, act }, bonus = 0) => {
    const closed = laugh.squint > 0.47;
    for (let i = 0; i < 2; i++) {
      eyesOpen[i].scale.y = 1 - 0.954 * Math.max(blink, laugh.squint);
      eyesOpen[i].visible = !closed;
      lids[i].visible = closed;
    }
    smile(Math.max(laugh.jaw, bonus * act));
  };
}
