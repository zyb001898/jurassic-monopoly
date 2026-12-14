import { T, TAU, pi, cos, sin, smooth, group, mesh, surface, rod, cube, ball, bake, vec } from './kit.js';
import { creature } from './fauna.js';
import { flockPath, descent, drops } from './spectacles.js';

// Geometry and materials are allocated lazily, at most once per island.
// Only the selected spectacle is submitted. No pickable or collidable meshes.
function migration(root) {
  const flock = Array.from({ length: 7 }, () => creature(root, 'wing'));
  for (const bird of flock)
    bird.root.traverse((n) => {
      n.castShadow = false;
    });
  return (t, { camera, range }) => {
    flock.forEach((a, i) => {
      const p = flockPath(t, i);
      const g = a.root;
      g.position.set(p.x, p.y, p.z);
      const d = camera.position.distanceTo(g.position);
      g.visible = d > 9 && (range > 42 || d > range + 2);
      if (!g.visible) return;
      g.rotation.set(p.bank, p.yaw, 0.052 * sin(t * 0.83 + i) - 0.081, 'YXZ');
      g.scale.setScalar(p.scale);
      a.pose(t * (0.921 + 0.032 * i) + i * 0.684, 0.24, true);
    });
  };
}

// Each canopy is made from twelve rounded fabric gores. Seams continue as
// taut suspension lines to the four top corners of a slatted crate.
function parasol(root, colour) {
  const p = group(root);
  const cloth = group(p, 0, 2.25);
  for (let i = 0; i < 12; i++) {
    const points = [],
      tris = [];
    for (let r = 0; r <= 12; r++) {
      const theta = 0.059 + (1.468 * r) / 12;
      for (let j = 0; j <= 6; j++) {
        const a = (TAU * (i + j / 6)) / 12;
        const pleat = sin((pi * j) / 6);
        const radius = (1.171 + 0.137 * pleat) * sin(theta);
        points.push(
          radius * cos(a),
          1.109 * cos(theta) + 0.086 * pleat * sin(theta) - 0.149 * pleat * (r / 12) ** 8,
          radius * sin(a),
        );
        const k = r * 7 + j;
        if (r && j) tris.push(k - 8, k - 7, k - 1, k - 7, k, k - 1);
      }
    }
    mesh(cloth, surface(points, tris), i % 2 ? colour : '#fff1c6');
    const a = (TAU * i) / 12,
      x = cos(a),
      z = sin(a);
    rod(
      p,
      '#f8dfae',
      [1.171 * x, 2.299, 1.171 * z],
      [x >= 0 ? 0.38 : -0.38, 0.321, z >= 0 ? 0.329 : -0.329],
      0.012,
    );
  }
  ball(cloth, '#d58c38', 0, 1.101, 0, 0.12, 0.074, 0.12, 12);
  cube(p, '#90512a', 0, 0, 0, 0.896, 0.619, 0.766, 0.055);
  for (const s of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      cube(p, '#dfa35d', 0, 0.18 * i, 0.388 * s, 0.852, 0.164, 0.044, 0.011);
      cube(p, '#c58449', 0.457 * s, 0.18 * i, 0, 0.043, 0.164, 0.751, 0.011);
    }
    cube(p, '#345956', 0.319 * s, 0.003, 0, 0.087, 0.648, 0.85, 0.014);
    for (const k of [-1, 1]) cube(p, '#ffe6a3', s * 0.32, k * 0.188, 0.428, 0.052, 0.052, 0.012, 0.006);
    cube(p, '#fff7d8', 0, 0, 0.416 * s, 0.303, 0.308, 0.043, 0.026);
    cube(p, colour, 0, 0, 0.443 * s, 0.214, 0.076, 0.025);
    cube(p, colour, 0, 0, 0.444 * s, 0.076, 0.212, 0.025);
  }
  bake(p, false).material.side = T.DoubleSide;
  return p;
}
function supplies(root) {
  const fleet = drops.map((_, i) => parasol(root, ['#e36035', '#18817a', '#d64357'][i]));
  return (t, { camera, range }) =>
    fleet.forEach((g, i) => {
      const v = descent(t, i);
      g.position.set(v.x, v.y, v.z);
      g.visible = camera.position.distanceTo(g.position) > Math.min(range + 2.56, 23) && v.size > 0.001;
      g.rotation.set(0.072 * cos(t * 1.19 + i), v.yaw, v.swing, 'YXZ');
      g.scale.setScalar(v.size);
    });
}

function randomStream(n) {
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}

// All transparent rain ribbons fall through the same world volume as the
// terrain. Depth testing stops the streaks when they reach the map.
function shower(root) {
  const rand = randomStream(6312);
  const xyz = [],
    data = [],
    tri = [];
  const n = 3400;
  for (let i = 0; i < n; i++) {
    const x = rand(),
      y = rand(),
      z = rand(),
      speed = rand();
    const j = i * 4;
    for (const [a, b] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      xyz.push(x, y, z);
      data.push(speed, a, b);
    }
    tri.push(j, j + 1, j + 2, j + 2, j + 3, j);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('profile', new T.Float32BufferAttribute(data, 3));
  geo.setIndex(tri);
  const uniforms = {
    t: { value: 0 },
    span: { value: 40 },
    sampleAt: { value: vec() },
    force: { value: 1 },
  };
  const m = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      attribute vec3 profile;
      uniform float t,span,force;
      uniform vec3 sampleAt;
      varying float alpha;
      void main(){
        float speed = .79+.44*profile.x;
        float y=fract(position.y-t*speed*.68)*18.;
        vec2 origin=(position.xz-.5)*span;
        vec2 wind=vec2(.302,.085)*y;
        vec3 xyz=vec3(sampleAt.x+origin.x-wind.x,y,sampleAt.z+origin.y-wind.y);
        float len=mix(.272,.647,profile.x)*clamp(span*.022,1.,1.7);
        xyz+=profile.z*len*vec3(-.302,1.,-.085);
        vec4 mv=modelViewMatrix*vec4(xyz,1.);
        float distance=-mv.z;
        mv.x +=profile.y*clamp(.00055*distance,.004,.048);
        alpha=(.08+.34*profile.z)*smoothstep(1.8,6.,distance)*(1.-smoothstep(.41,.5,length(origin)/span))*force;
        alpha*=.65+.35*profile.x;
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader: `
      varying float alpha;
      void main() {
        gl_FragColor=vec4(.704,.855,1.,alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  m.forceSinglePass = true;
  const rain = new T.Mesh(geo, m);
  rain.frustumCulled = false;
  rain.renderOrder = 17;
  root.add(rain);
  return (t, { aim, range, overcast }) => {
    uniforms.t.value = t;
    uniforms.span.value = Math.min(96, Math.max(32, range * 1.31));
    uniforms.sampleAt.value.copy(aim);
    uniforms.force.value = overcast * (0.85 + 0.13 * sin(t * 0.73));
  };
}

// Independent particles trace a section of the preceding trajectory. Both
// effects use actual world positions, depth testing and perspective sizes.
// One point cloud draws all colours, trails and halos in a show.
function starField(root, meteor = false) {
  const coords = [],
    colours = [],
    tracks = [],
    origins = [];
  const seed = randomStream(1963);
  const star = (position, base, hue, profile) => {
    coords.push(...position);
    origins.push(...base);
    colours.push(...hue);
    tracks.push(...profile);
  };
  if (meteor) {
    // Trailing ice-blue specks; each star passes behind the ridgeline.
    for (let i = 0; i < 14; i++) {
      const radiant = [-28 + seed() * 45, 16 + seed() * 9, -(6 + seed() * 16), i * 0.729];
      const trajectory = [8.2 + seed() * 6.1, -(4 + seed() * 2), seed() * 3.35];
      const hue = [0.47 + 0.44 * seed(), 0.76 + 0.23 * seed(), 1];
      const size = 1.15 + seed() * 0.576;
      for (let j = 0; j < 76; j++) star(trajectory, radiant, hue, [j / 75, size, 0, 0]);
      star(trajectory, radiant, [0.45, 0.63, 1], [0, size, 1, 0]);
    }
  } else {
    // Offset the showers over the water, keeping the gates and central
    // volcano readable from the default camera.
    const bursts = [
      [-21, 11.62, -11.7, 1.23, 5.71, '#ffac53'],
      [19, 13.51, -10, 1.09, 6.53, '#62e5ff'],
      [7.3, 12, -19.8, 0.33, 3.64, '#ffc35c'],
      [-12.87, 11, -16.8, 5.86, 4.3, '#fa7895'],
      [-24.24, 9.9, -4.2, 4.46, 3.76, '#58ffe0'],
      [23.93, 9.35, -5, 4.93, 4.96, '#fe9569'],
      [15.47, 10.4, -13.62, 3.37, 3.94, '#ff8aae'],
      [-15.54, 14.33, -12.88, 3.19, 5.89, '#a788ff'],
    ];
    for (const [x, y, z, offset, size, colour] of bursts) {
      const pos = [x, y + 2.79, z, offset],
        hue = new T.Color(colour).toArray();
      for (let i = 0; i < 86; i++) {
        const a = i * 2.399963,
          v = (i + 0.5) / 43 - 1;
        const radius = Math.sqrt(1 - v * v),
          speed = size * (0.76 + 0.32 * seed());
        const velocity = [cos(a) * radius * speed, v * speed, sin(a) * radius * speed];
        const life = 0.79 + 0.38 * seed(),
          tone = seed() < 0.18 ? [1, 0.77, 0.335] : hue;
        for (let j = 0; j < 25; j++) star(velocity, pos, tone, [j / 24, life, 0, i]);
        if (i % 2 === 0) star(velocity, pos, tone, [0, life, 1, i]);
      }
      for (let j = 0; j < 42; j++) star([0, 0, 0], pos, [1, 0.68, 0.286], [j / 41, 1, 2, 0]);
    }
  }
  const geo = new T.BufferGeometry();
  for (const [name, values, n] of [
    ['position', coords, 3],
    ['tint', colours, 3],
    ['track', tracks, 4],
    ['origin', origins, 4],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(values, n));
  const uniforms = { time: { value: 0 }, height: { value: 720 }, fade: { value: 1 } };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec3 tint;
      attribute vec4 track,origin;
      uniform float time,height,fade;
      varying vec3 lightColour;
      varying float opacity;
      void main(){
        float lag=track.x;
        bool halo=track.z==1.;
        vec3 p=origin.xyz;
        float strength=0.;
        float radius=.241;
        lightColour=tint;
        ${
          meteor
            ? `
          float cycle=mod(time+origin.w,10.206);
          float age=cycle-lag*.754;
          strength=smoothstep(0.,.161,age)*(1.-smoothstep(1.14,1.787,cycle));
          p+=position*age;
          radius=track.y*(.229-.15*sqrt(lag));
          lightColour=mix(tint,vec3(1.),1.-smoothstep(0.,.08,lag));
        `
            : `
          float cycle=mod(time+origin.w,6.87);
          if(track.z==2.) {
            float progress=cycle-.233*lag;
            p.y*=1.-pow(1.-clamp(progress,0.,1.),1.66);
            p.x-=1.-clamp(progress,0.,1.);
            strength=smoothstep(0.,.16,progress)*(1.-smoothstep(.957,1.011,progress));
          } else {
            float age=cycle-1.-lag*.521;
            float t=max(age,0.);
            p+=position*(1.-exp(-t*1.62));
            p.y-=.825*t*t;
            strength=smoothstep(0.,.135,age)*(1.-smoothstep(1.13,2.532,t/track.y));
            strength*=.86+.13*sin(11.*t+track.w*41.3);
            radius=track.y*(.282-.191*lag);
            lightColour=mix(tint,vec3(1.,.956,.756),.36*(1.-lag));
          }
        `
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        opacity=fade*strength*(1.-lag)*(halo?.16:mix(1.,.55,smoothstep(.0,.26,lag)));
        float depth=max(.1,-mv.z);
        gl_PointSize=clamp(radius*height*.5*projectionMatrix[1][1]/depth,1.32,14.)*(halo?3.79:1.);
        gl_Position=opacity<.002?vec4(-3.,-3.,-3.,1.):projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec3 lightColour;
      varying float opacity;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(lightColour,opacity*(1.-smoothstep(.033,.494,r)));
        #include <colorspace_fragment>
      }`,
  });
  const sparks = new T.Points(geo, material);
  sparks.frustumCulled = false;
  sparks.renderOrder = 20;
  root.add(sparks);
  return (t, { range, pixels, heading }) => {
    root.rotation.y = meteor ? heading : 0;
    uniforms.time.value = t;
    uniforms.height.value = pixels;
    uniforms.fade.value = 0.34 + 0.66 * smooth((range - 12) / 23);
  };
}

const builders = {
  migration,
  airdrop: supplies,
  storm: shower,
  anniversary: starField,
  meteor: (g) => starField(g, true),
};
export function spectacleStage(parent) {
  const cache = new Map();
  let playing, last, epoch;
  function update(show, time, context) {
    const id = show?.id;
    if (last !== id) {
      if (playing) playing.root.visible = false;
      last = id;
      epoch = time;
      playing = null;
      if (!id) return;
      if (!cache.has(id)) {
        const root = group(parent);
        root.name = 'park-' + id;
        cache.set(id, { root, pose: builders[id](root) });
      }
      playing = cache.get(id);
      playing.root.visible = true;
    }
    if (playing) playing.pose(context.reduced ? 0.36 : time - epoch, context);
  }
  return update;
}
