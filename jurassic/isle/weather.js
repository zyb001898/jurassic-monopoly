import {
  T,
  pi,
  world,
  mesh,
  vec,
  rand,
  sin,
  cos,
  mix,
  clamp,
  abs,
  max,
  surface,
  lamps,
  motions,
} from './kit.js';
export const times = [
  {
    sky: '#32ade8',
    haze: '#ffefc1',
    mist: '#a6d8e1',
    sun: '#fff0ce',
    low: '#d69c76',
    key: 2.19,
    hemi: 1.45,
    top: '#e3f0ff',
    rear: '#ffedb6',
    raw: '#62e5c6',
    deep: '#065686',
    water: '#d3ffec',
    angle: [-9, 13, 6],
  },
  {
    sky: '#9b79bc',
    haze: '#ffcc88',
    mist: '#ffc6a0',
    sun: '#ffb672',
    low: '#dc8e85',
    key: 2.61,
    hemi: 1.29,
    top: '#ffdfed',
    rear: '#ffbc5c',
    raw: '#67bcb6',
    deep: '#345377',
    water: '#fff9bc',
    angle: [-11, 7, 3],
  },
  {
    sky: '#10173d',
    haze: '#5e699c',
    mist: '#223862',
    sun: '#87bdff',
    low: '#635ead',
    key: 1.46,
    hemi: 0.93,
    top: '#789fff',
    rear: '#a4e4ff',
    raw: '#25b6aa',
    deep: '#113360',
    water: '#8efffa',
    angle: [-6, 13, 8],
  },
];
export const tide = {
  coastMap: { value: null },
  t: { value: 0 },
  dark: { value: 0 },
  dusk: { value: 0 },
  sky: { value: new T.Color() },
  haze: { value: new T.Color() },
  raw: { value: new T.Color() },
  water: { value: new T.Color() },
  deep: { value: new T.Color() },
};
function skyBox() {
  const m = new T.ShaderMaterial({
    uniforms: tide,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 sky,haze; uniform float t,dark,dusk; varying vec3 v;
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.898,78.233)))*43758.5453);}
  void main(){
   vec3 d=normalize(v);float a=smoothstep(-.223,-.048,d.y);
   vec3 col=mix(haze,sky,a);
   vec2 uv=d.xy/max(.1,-d.z);
   vec2 center=vec2(-.19,-.105);
   float r=length(uv-center);
   col+=vec3(1.,.79,.39)*.28*exp(-r*10.)*(1.-dark);
   float moon=smoothstep(.021,.022,length(uv-center-vec2(.011,.008)));
   col+=mix(vec3(1.,.77,.48)*(.73+.43*dusk),vec3(1.,.93,.72)*moon,dark)*(1.-smoothstep(.023,.024,r));
   col+=vec3(.24,.45,1.)*.32*dark*exp(-r*31.);
   vec2 cell=uv*77.;float k=hash(floor(cell));float l=length(fract(cell)-.5);
   col+=dark*vec3(.9,.97,1.)*smoothstep(.949,1.,k)*(1.-smoothstep(.015,.17,l))*(1.5+sin(t*1.44+k*553.))*(1.-step(-.01,d.z));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`,
  });
  const sky = mesh(world, new T.SphereGeometry(121, 36, 20), m);
  sky.castShadow = sky.receiveShadow = false;
  sky.renderOrder = -100;
  sky.frustumCulled = false;
  return sky;
}
export function atmosphere() {
  const sky = skyBox();
  world.fog = new T.Fog(0xc0e5df, 24.2, 45.5);
  const key = new T.DirectionalLight(),
    hemi = new T.HemisphereLight(),
    rim = new T.DirectionalLight(),
    fill = new T.DirectionalLight();
  world.add(key, hemi, rim, fill);
  rim.position.set(2.5, 5, -8);
  fill.position.set(3, 4, 7);
  fill.color.set('#fff4e5');
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -31, right: 31, top: 32, bottom: -32, near: 0.12, far: 84 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.043;
  key.shadow.bias = -0.00027;
  key.shadow.radius = 2.65;
  const lamp = new T.PointLight('#ffb467', 0, 9, 1.5);
  world.add(lamp);
  const c = new T.Color(),
    v = vec();
  let last = -1;
  return (x, t, camera, focus) => {
    sky.position.copy(camera.position);
    lamp.position.copy(focus);
    lamp.position.y += 3;
    tide.t.value = t;
    if (x === last) return false;
    last = x;
    const f = x >= 1 ? 1 : 0,
      a = times[f],
      b = times[f + 1],
      u = x - f;
    const C = (dst, k) => dst.set(a[k]).lerp(c.set(b[k]), u);
    for (const k of ['sky', 'haze', 'raw', 'water', 'deep']) C(tide[k].value, k);
    C(world.fog.color, 'mist');
    C(key.color, 'sun');
    C(hemi.color, 'top');
    C(hemi.groundColor, 'low');
    C(rim.color, 'rear');
    const night = clamp(x - 1),
      dusk = 1 - abs(1 - x);
    key.position.fromArray(a.angle).lerp(v.fromArray(b.angle), u).normalize().multiplyScalar(45);
    key.intensity = mix(a.key, b.key, u);
    hemi.intensity = mix(a.hemi, b.hemi, u);
    rim.intensity = 1.31 + 0.59 * dusk - 0.4 * night;
    fill.intensity = 0.42 - 0.34 * night;
    tide.dark.value = night;
    tide.dusk.value = dusk;
    lamp.intensity = 11 * (night + 0.16 * dusk);
    for (const { g, mat, day, strength } of lamps) {
      if (g) g.material.opacity = strength * (0.028 + 0.93 * night + 0.38 * dusk);
      else mat.emissiveIntensity = day + night * 2.25 + dusk * 0.96;
    }
    return true;
  };
}
export function water(sea = false) {
  const mat = new T.ShaderMaterial({
    uniforms: tide,
    side: T.DoubleSide,
    vertexShader: `
 varying vec3 wp;varying vec2 vUv;
 void main(){vUv=uv;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `
 uniform float t,dark,dusk;
 uniform vec3 raw,deep,water,sky,haze;uniform sampler2D coastMap;
 varying vec3 wp;varying vec2 vUv;
 float hash(vec2 v){return fract(sin(dot(v,vec2(27.1,65.191)))*4434.91);}
 float noise(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
 void main(){
  vec2 p=wp.xz;
  float w=noise(p*vec2(2.1,8.)+vec2(-t*.77,t*.39));
  float u=noise(p*vec2(1.,4.9)+vec2(-t*.48,t*.12));
  float v=noise(p*vec2(1.9,14.)+vec2(-t*.38,-t*.3));
  float edge=${sea ? '0.0' : 'abs(vUv.y*2.-1.)'};
  float a=.25+.37*w+.09*sin(p.y*6.+t+.9*w)+.34*edge;
  vec3 col=mix(deep,raw,a);
  col+=water*.3*smoothstep(.63,.83,u);
  col+=water*(.75*smoothstep(.771,.87,v*.74+u*.26)+.77*smoothstep(.84,.95,w));
  float coast=edge+.07*w+.032*sin(t*2.+p.x*2.);
  col=mix(col,water,smoothstep(.922,.955,coast)*.86);
   ${
     sea
       ? `
  vec2 q=p/vec2(1.095,.925);
  float radius=length(q);
  float bearing=atan(q.x,q.y)/6.2831853+2.5/36.;
  float coastR=texture2D(coastMap,vec2(bearing,.5)).r*36.;
  float dist=radius-coastR;
  float swell=noise(.42*p+vec2(.54,-.19)*t);
  float breakR=dist+.28*(w-.5)+.38*(swell-.4)-.128*sin(t*1.61+p.y*1.63);
  float shallow=1.-smoothstep(-.1,9.2,breakR+.83*sin(p.y+.77*sin(p.x)));
  float sandbar=1.-smoothstep(-.6,2.3,breakR);
  float band=sin(p.y*4.6+.56*sin(p.x*2.4+t)+.93*sin(2.4*p.y-t*.68)+t*.84);
  float shards=smoothstep(.72,.885,u)*smoothstep(.65,.83,band);
  vec3 surf=mix(deep,raw,.08+.06*w+.48*shallow+.23*sandbar+.096*(swell-.5)+.017*band);
  surf+=water*(.54*shards+.21*smoothstep(.85,.981,v));
  float lace=1.-smoothstep(.05,.16+.2*v,abs(breakR-.35));
  float wake=1.-smoothstep(.02,.125,abs(breakR-1.17-.16*band));
  surf=mix(surf,water,.83*lace+.49*wake*smoothstep(.21,.51,swell));
  float d=length(cameraPosition-wp);
  float mist=smoothstep(35.,90.,d)*smoothstep(36.,73.,radius);
  float aerial=smoothstep(72.,106.,cameraPosition.y);
  col=mix(surf, mix(sky,haze,.61),mist*(1.-.9*aerial*(1.-smoothstep(145.,288.,radius))));`
       : ''
   }
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`,
  });
  return mat;
}
export function falls(parent) {
  const waterfall = new T.ShaderMaterial({
    uniforms: tide,
    side: T.DoubleSide,
    vertexShader: `
 varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 q;uniform float t,dark,dusk;uniform vec3 raw,water;
 void main(){
 float x=q.x+sin(q.y*9.+t*2.)*.005;
 float a=sin(45.*x+q.y)*.12+sin(92.*x)*.062+sin(17.*x+q.y*3.-t)*.12;
 float b=sin(q.y*13.-t*5.+2.*sin(x*54.));
 float c=.32+a+max(0.,b)*.23+smoothstep(.86,.99,q.y)*.49+smoothstep(.44,.5,abs(x-.5))*.6;
 vec3 col=mix(raw,water,clamp(c,0.,1.))*(1.1-.41*dark);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
  });
  const verts = [],
    uv = [],
    ix = [];
  for (let k = 0; k <= 24; k++) {
    let t = k / 24;
    for (let i = 0; i <= 24; i++) {
      let u = i / 24;
      verts.push(
        -4.25 + (u - 0.5) * (1.881 - 0.241 * sin(t * pi) + 0.132 * t) + sin(t * 5) * 0.055,
        3.618 - 3.417 * t * t,
        -4.027 + t * 0.74 + 0.062 * sin(u * 18) + 0.081 * sin(u * pi),
      );
      uv.push(u, t);
      let a = k * 25 + i;
      if (i && k) ix.push(a - 26, a - 1, a, a - 26, a, a - 25);
    }
  }
  const sheet = mesh(parent, surface(verts, ix, uv), waterfall);
  sheet.castShadow = sheet.receiveShadow = false;
  const bubbles = new T.InstancedMesh(
    new T.SphereGeometry(1, 9, 7),
    new T.MeshPhongMaterial({ color: '#dbfff2' }),
    64,
  );
  bubbles.frustumCulled = false;
  parent.add(bubbles);
  const o = new T.Object3D();
  const data = Array.from({ length: 64 }, (_, i) => [
    rand(-0.89, 0.89),
    rand(-0.127, 0.37),
    rand(0.073, 0.247),
    rand(0, 5),
    rand(0.4, 1.3),
  ]);
  motions.push((t) => {
    data.forEach(([x, z, s, a, f], i) => {
      const u = (a + t * f) % 1,
        r = i < 42 ? s * (0.933 + 0.22 * sin(a + t * 3)) : s * 0.3 * (1 - u);
      o.position.set(
        -4.25 + x * (1 + u * 0.19),
        0.314 + (i < 42 ? 0.033 * cos(a + t * 2.7) : 4 * u * (1 - u) * (0.21 + f * 0.51)),
        -3.283 + z + u * 0.42,
      );
      o.scale.set(r * 1.217, r, r);
      o.updateMatrix();
      bubbles.setMatrixAt(i, o.matrix);
    });
    bubbles.instanceMatrix.needsUpdate = true;
  });
}
export function fireflies() {
  let xyz = [],
    seeds = [];
  for (let i = 0; i < 460; i++) {
    xyz.push(rand(-21, 21), rand(0.88, 5.45), rand(-18, 18));
    seeds.push(rand(0, 45));
  }
  let geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('seed', new T.Float32BufferAttribute(seeds, 1));
  let mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: tide,
    vertexShader: `
 uniform float t,dark,dusk;attribute float seed;varying float alpha;
 void main(){vec3 q=position+vec3(sin(seed+t*.68),cos(t+3.*seed)*.58,sin(seed*2.+t*.44))*.51;
 vec4 v=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;alpha=(.16+.84*pow(.5+.5*sin(t*2.2+seed),2.))*(dark+dusk*.42+.045);gl_PointSize=(160.+8.*seed)/(-v.z);}`,
    fragmentShader: `varying float alpha;void main(){float d=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,.89,.36,alpha*(exp(-d*10.)+1.-smoothstep(.03,.13,d)));}`,
  });
  world.add(new T.Points(geo, mat));
}
