import { T, ball, group, pipe, bake, vec, sin, cos, smooth } from './kit.js';

// Our offline GLB contains indexed meshes and normalized vertex paint, two scenes (near and far).
// Keep the binary backing store shared by both the island and the field guide.
const collection = new Map();
export function installFauna(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2)
    throw Error('动物模型文件损坏');
  const n = view.getUint32(12, true),
    start = bytes.byteOffset + 28 + n;
  const file = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + n)));
  function data(index) {
    const a = file.accessors[index],
      stride = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type];
    const ctor = { 5123: Uint16Array, 5126: Float32Array, 5121: Uint8Array }[a.componentType];
    return new T.BufferAttribute(
      new ctor(bytes.buffer, start + file.bufferViews[a.bufferView].byteOffset, a.count * stride),
      stride,
      !!a.normalized,
    );
  }
  for (const [lod, scene] of file.scenes.entries())
    for (const k of scene.nodes) {
      const node = file.nodes[k],
        mesh = file.meshes[node.mesh].primitives[0],
        attrs = mesh.attributes;
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', data(attrs.POSITION));
      geo.setAttribute('normal', data(attrs.NORMAL));
      geo.setAttribute('color', data(attrs.COLOR_0));
      geo.setIndex(data(mesh.indices));
      const { spine } = node.extras,
        xyz = geo.attributes.position;
      const factors = new Float32Array(xyz.count * 2);
      for (let j = 0; j < xyz.count; j++) {
        const x = xyz.getX(j),
          y = xyz.getY(j);
        let i = 1;
        while (i < spine.length - 1 && x > spine[i][0]) i++;
        const [ax, ay, ar] = spine[i - 1],
          [bx, by, br] = spine[i];
        const u = Math.max(0, Math.min(1, (x - ax) / (bx - ax)));
        factors[j * 2] = y - (ay + (by - ay) * u);
        factors[j * 2 + 1] = ar + (br - ar) * u;
      }
      geo.setAttribute('flank', new T.BufferAttribute(factors, 2));
      geo.computeBoundingSphere();
      geo.computeBoundingBox();
      if (!collection.has(node.name)) collection.set(node.name, { rig: node.extras, levels: [] });
      collection.get(node.name).levels[lod] = geo;
    }
}
const vertex = `
uniform vec3 neckPivot, tailPivot;
uniform mat3 neckMatrix;
uniform vec4 pose;
uniform vec4 jawPivot;
uniform float mouthOpen;
mat3 jawMotion(vec3 v) {
  float bottom = v.y-jawPivot.y-(v.x-jawPivot.x)*jawPivot.z;
  float hinge = smoothstep(-.14, .12, v.x-jawPivot.x);
  float angle = -mouthOpen * hinge * (1.-smoothstep(-.045,.045,bottom));
  float c=cos(angle), s=sin(angle);
  return mat3(c,s,0.,-s,c,0.,0.,0.,1.);
}
uniform vec4 wings;
attribute vec2 flank;
varying vec2 vFlank;
varying vec3 vModel;
mat3 swayY(float a) {
  float c=cos(a), s=sin(a);
  return mat3(c,0.,-s,0.,1.,0.,s,0.,c);
}
mat3 swayX(float a) {
  float c=cos(a), s=sin(a);
  return mat3(1.,0.,0.,0.,c,s,0.,-s,c);
}
float throat(vec3 v) {
  float h=smoothstep(neckPivot.x-.37,neckPivot.x+.33,v.x+max(0.,v.y-neckPivot.y)*pose.w);
  if(wings.w==0.) h*=smoothstep(.38,.82,v.y+max(0.,v.x-1.23)*1.3);
  return h;
}
mat3 tailMatrix(vec3 v) {
  float w=smoothstep(-.12,1.98,tailPivot.x-v.x);
  return swayY(pose.y*w+pose.z*w*w);
}
float flex(vec3 v) {
  return smoothstep(.52,1.28,abs(v.z))*wings.w*(1.-smoothstep(.69,1.15,v.x));
}
`;
const deform = `
  vModel=position;
  vFlank=flank;
  float w=throat(position);
  vec3 chest = vec3(0.,pose.x*smoothstep(-.5,1.55,position.y),0.);
  vec3 transformed = tailPivot + tailMatrix(position)*(position-tailPivot);
  vec3 headPos=position;
  if (mouthOpen > 0.) headPos=vec3(jawPivot.xy,0.)+jawMotion(position)*(position-vec3(jawPivot.xy,0.));
  transformed = mix(transformed, neckPivot+neckMatrix*(headPos-neckPivot), w);
  transformed += mix(chest, vec3(0.,pose.x,0.),w);
  if(wings.w>0.0) {
    float t=flex(position)*sign(position.z);
    float wave=wings.x+wings.y*smoothstep(.6,3.,abs(position.z))+wings.z*position.x*.28;
    transformed = swayX(t*wave)*transformed;
  }
`;
function animateSkin(mat, controls) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, controls);
    shader.vertexShader =
      vertex +
      shader.vertexShader.replace('#include <begin_vertex>', deform).replace(
        '#include <beginnormal_vertex>',
        `
        #include <beginnormal_vertex>
        if (mouthOpen>0.) objectNormal=jawMotion(position)*objectNormal;
        objectNormal = mix(tailMatrix(position)*objectNormal, neckMatrix*objectNormal, throat(position));
        if(wings.w>0.) objectNormal = swayX(flex(position)*sign(position.z)*(wings.x+wings.y*smoothstep(.6,3.,abs(position.z))))*objectNormal;
      `,
      );
    if (!mat.isMeshDepthMaterial)
      shader.fragmentShader =
        'varying vec3 vModel; varying vec2 vFlank; uniform vec3 spotColor; uniform vec3 marks;\n' +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        // Satin, finely stippled vinyl with a soft edge highlight.
        vec3 q=vModel*116.;
        float detail=sin(q.x+sin(q.z*1.21))*sin(q.y+.9*cos(q.x*1.41))*cos(.8*q.z);
        diffuseColor.rgb*=1.+.039*detail;
        // Contours in object space stay on the animal as the tail and neck turn.
        if (vModel.x < .998 && vModel.x > -2.46 && abs(vModel.z)>.107) {
          float along=(vModel.x+2.46)*marks.x;
          float index=floor(along);
          float rnd=sin(index*4.31+marks.y);
          float u=(fract(along)-.5)/marks.x;
          float v=vFlank.x-(.158+.131*rnd)*vFlank.y;
          float rad=marks.z*(.9+.263*rnd)*min(1.,vFlank.y*3.51);
          float d=length(vec2(u-.31*v, v*(.92-.22*mod(index,2.))));
          float blend=1.-smoothstep(rad*.71,rad*1.06,d);
          float halo=1.-smoothstep(rad*.88,rad*1.56,d);
          float alpha=smoothstep(.11,.371,abs(vModel.z));
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.776,halo*alpha);
          diffuseColor.rgb=mix(diffuseColor.rgb,spotColor,blend*alpha*.778);
        }
      `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
        float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight += edge*(.052+diffuseColor.rgb*vec3(.3,.22,.18))*max(.12,.62+normal.y*.45);
        #include <opaque_fragment>`,
          );
  };
  mat.customProgramCacheKey = () => 'island-creature';
}
function details(face, rig) {
  const [ex, ey, ez, r, angle, hue] = rig.eyes,
    eyes = [];
  const [cx, cy] = rig.bite || [0, 0];
  const jaw = group(face, cx, cy, 0),
    lower = group(jaw, -cx, -cy, 0);
  for (const [sign, radius, points] of rig.gums || []) {
    const arch = [
      ...points,
      ...points
        .slice(0, -1)
        .reverse()
        .map(([x, y, z]) => [x, y, -z]),
    ];
    const edge = arch.map(([x, y, z], i) => [
      x,
      y + sign * radius * (0.17 + 0.86 * (Math.abs(i / (arch.length - 1) - 0.5) * 2) ** 12),
      z,
    ]);
    pipe(sign === 1 ? face : lower, '#a84747', edge, radius, 64, 12);
  }
  for (const side of [-1, 1]) {
    const eye = group(face, ex, ey, ez * side);
    eye.rotation.y = side === 1 ? angle : Math.PI - angle;
    // The iris, pupil and two catchlights have their own depth.
    ball(eye, '#341f29', 0, 0, 0, r * 1.08, r * 1.17, r * 0.61, 21);
    ball(eye, '#' + hue, 0, 0, r * 0.196, r * 0.941, r * 1.03, r * 0.57, 20);
    ball(eye, '#211c2b', r * 0.112 * side, r * 0.052, r * 0.418, r * 0.749, r * 0.859, r * 0.481, 22);
    ball(eye, '#fffef5', r * 0.327 * side, r * 0.424, r * 0.849, r * 0.228, r * 0.25, r * 0.141, 13);
    ball(eye, '#fff4cd', -r * 0.244 * side, -r * 0.347, r * 0.838, r * 0.101, r * 0.098, r * 0.083, 10);
    bake(eye, false);
    eyes.push(eye);
    if (rig.nose.length) {
      const [x, y, z, r, yaw] = rig.nose,
        nostril = group(face, x, y, z * side);
      nostril.rotation.y = side === 1 ? yaw : Math.PI - yaw;
      nostril.rotation.z = side * 0.43;
      ball(nostril, '#412533', 0, 0, -r * 0.399, r * 1.12, r * 0.728, r * 0.41, 13);
    }
    for (const [x, y, z, r, h, depth] of rig.teeth) {
      const d = h > 0 ? -1 : 1;
      // A buried root, a short rounded crown and a recurved tip. Both rows follow their own jaw.
      pipe(
        h > 0 ? lower : face,
        '#fff0cd',
        [
          [x, y + depth * d, z * side],
          [x, y + 0.24 * r * d, z * side],
          [x - 0.045 * r, y + h * 0.34, z * side],
          [x - 0.148 * r, y + h * 0.72, (z - 0.072 * r) * side],
          [x - 0.42 * r, y + h, (z - 0.157 * r) * side],
        ],
        [r * 0.82, r, r * 0.804, r * 0.457, 0.002],
        10,
        10,
      );
    }
  }
  bake(lower, true);
  bake(face, true, new Set([...eyes, jaw]));
  return { eyes, jaw };
}

export function creature(parent, id) {
  const { rig, levels } = collection.get(id);
  const root = group(parent),
    head = group(root, ...rig.pivot),
    face = group(head, ...rig.pivot.map((v) => -v));
  const { eyes, jaw } = details(face, rig);
  const distant = group(head, ...rig.pivot.map((v) => -v));
  const [ex, ey, ez, r, angle] = rig.eyes;
  for (const side of [-1, 1]) {
    const eye = ball(distant, '#281b23', ex, ey, ez * side, r * 1.08, r * 1.17, r, 8);
    eye.rotation.y = side === 1 ? angle : Math.PI - angle;
  }
  bake(distant, false);

  const sea = rig.style === 'sea',
    bird = id === 'wing',
    long = id === 'long' || id === 'plesio';
  const controls = {
    jawPivot: { value: new T.Vector4(...(rig.bite || [0, 0, 0, 0])) },
    mouthOpen: { value: 0 },
    spotColor: { value: new T.Color('#' + rig.spot) },
    marks: {
      value: vec(
        sea ? 4.8 : long ? 3.3 : id === 'raptor' ? 5.1 : 3.61,
        id.charCodeAt(0),
        sea ? 0.047 : long ? 0.094 : 0.073,
      ),
    },
    neckPivot: { value: vec(...rig.pivot) },
    tailPivot: { value: vec(...rig.tail) },
    neckMatrix: { value: new T.Matrix3() },
    pose: { value: new T.Vector4(0, 0, 0, long ? 0.53 : 0.23) },
    wings: { value: new T.Vector4(0, 0, 0, bird ? 1 : sea ? 0.76 : 0) },
  };
  const skin = new T.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: 0x202024 });
  const body = new T.Mesh(levels[0], skin);
  root.add(body);
  body.castShadow = body.receiveShadow = true;
  body.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  animateSkin(skin, controls);
  animateSkin(body.customDepthMaterial, controls);
  const phase = id.length * 2.751,
    beat = 1.46 + (id.charCodeAt(0) % 5) * 0.119;
  const matrix = new T.Matrix4();
  function pose(t, reaction = 0, far = false) {
    body.geometry = levels[far ? 1 : 0];
    face.visible = !far;
    distant.visible = far;
    const a = t * beat + phase,
      flutter = 0.5 - 0.5 * cos(2.34 * a);
    const breath = (sea ? 0.008 : 0.029) * sin(a);
    head.position.y = rig.pivot[1] + breath;
    const gape = rig.bite ? 0.013 * (1 + sin(a * 0.82)) + (0.164 + 0.101 * flutter) * reaction : 0;
    jaw.rotation.z = -gape;
    controls.mouthOpen.value = gape;
    const pitch =
      (long ? 0.097 : 0.057) * sin(a * 0.63) +
      reaction * (['rex', 'carno', 'para', 'mosa', 'raptor'].includes(id) ? 0.276 : long ? 0.155 : -0.246);
    head.rotation.set(
      0.06 * sin(a * 0.47) + reaction * 0.11,
      0.114 * sin(a * 0.58) + reaction * (0.32 + 0.15 * flutter),
      pitch,
      'YXZ',
    );
    controls.neckMatrix.value.setFromMatrix4(matrix.makeRotationFromEuler(head.rotation));
    controls.pose.value.set(
      breath,
      (sea ? 0.285 : 0.166) * sin(a * 1.164) + reaction * 0.23,
      0.114 * sin(a * 1.164 - 0.91),
      long ? 0.53 : 0.23,
    );
    if (sea || bird)
      controls.wings.value.set(
        (bird ? 0.39 : 0.234) * sin(a * 1.42),
        0.168 * sin(a * 1.42 - 1.34),
        0.21 * cos(a),
        bird ? 1 : 0.76,
      );
    if (!far) {
      const blink = Math.max(0, 1 - Math.abs(((t + phase) % 4.66) - 2.79) / 0.103);
      for (const eye of eyes) eye.scale.y = 1 - 0.927 * smooth(blink);
    }
  }
  pose(0);
  return { root, body, head, pose, bounds: levels[0].boundingBox.clone() };
}
