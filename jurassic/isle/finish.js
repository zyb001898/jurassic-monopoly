import { T } from './kit.js';
// A single depth-aware pass for contact occlusion, distant softness and colour grading.
export function finish(renderer, camera, scene, samples = 2) {
  const out = new T.WebGLRenderTarget(1, 1, {
    samples: Math.min(samples, renderer.capabilities.maxSamples),
    depthBuffer: true,
  });
  out.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    quad = new T.Scene();
  const uniforms = {
    clr: { value: out.texture },
    depth: { value: out.depthTexture },
    pixel: { value: new T.Vector2() },
    planes: { value: new T.Vector2() },
    focus: { value: 22 },
    optics: { value: new T.Vector2() },
    bias: { value: 0 },
  };
  const shader = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 uniform sampler2D clr,depth;uniform vec2 pixel,optics;uniform float focus,bias;varying vec2 st;
 uniform vec2 planes;
 float viewZ(vec2 q){float z=texture2D(depth,q).r;return planes.x*planes.y / (planes.y-z*(planes.y-planes.x));}
 vec3 pos(vec2 q,float z){return vec3((q*2.-1.)*optics*z,-z);}
 float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){
   vec3 base=texture2D(clr,st).rgb;
   float z=viewZ(st);
   float f=max(.0,(z-focus)/focus);
   // Keep distant skies sharp on a landscape lens, including transparent trails.
   float coc=smoothstep(.23,1.42,f)*(1.-smoothstep(25.,50.,focus));
   float ao=0.;
   vec3 p=pos(st,z);
   if(z<focus*1.53){
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    float radius=clamp(min(focus,25.)*.017,.164,.58);
    float a=rand(gl_FragCoord.xy)*6.28318;
    vec2 ray=vec2(cos(a),sin(a));
    for(int i=0;i<10;i++){
      float stepR=(float(i)+.68)/10.;
      vec2 uv=st+(.025+stepR*stepR)*ray*radius/(2.*optics*z);
      vec3 v=pos(uv,viewZ(uv))-p;
      float l=length(v);
      ao+=max(0.,dot(n,v)/max(l,.005)-.06)*max(0.,1.-l/(radius*1.59))*smoothstep(.005,.026,l);
      ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
    }
    ao=clamp(ao*.157,0.,.64);
    base*=vec3(1.)-ao*vec3(.94,1.,.995);
   }
   if(coc>.001){
    vec3 b=vec3(0.);
    vec2 ray=vec2(1.,0.);
    for(int j=0;j<12;j++){
      vec2 d=ray*sqrt((float(j)+.8)/12.)*(coc*.006)*vec2(pixel.x/pixel.y,1.);
      b+=texture2D(clr,st+d).rgb;
      ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
    }
    base=mix(base,b/12.,smoothstep(.0,.27,coc)*.92);
   }
   vec2 offset=(st-.5);float vign=1.-.37*dot(offset,offset);
   base*=vign;
   vec3 tone=pow(max(base,vec3(.0)),vec3(1.07,1.082,1.063))*vec3(1.042,1.023,1.028);
   tone+=vec3(.003,.005,.008)*(1.-.7*bias);
   gl_FragColor=vec4(tone,1.);
   #include <colorspace_fragment>
   gl_FragColor.rgb+=(rand(gl_FragCoord.yx)-.5)*.011;
 }`,
  });
  quad.add(new T.Mesh(new T.PlaneGeometry(2, 2), shader));
  function size() {
    const sz = renderer.getDrawingBufferSize(new T.Vector2());
    out.setSize(sz.x, sz.y);
    uniforms.pixel.value.set(1 / sz.x, 1 / sz.y);
  }
  function draw(focus, night) {
    let y = Math.tan((camera.fov * Math.PI) / 360);
    uniforms.optics.value.set(y * camera.aspect, y);
    uniforms.planes.value.set(camera.near, camera.far);
    uniforms.focus.value = focus;
    uniforms.bias.value = night;
    renderer.setRenderTarget(out);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(quad, ortho);
  }
  return {
    size,
    draw,
    dispose() {
      out.dispose();
      shader.dispose();
      quad.children[0].geometry.dispose();
    },
  };
}
