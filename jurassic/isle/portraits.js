import { T, sin, cos, abs, smooth, canvasTexture, vec } from './kit.js';
import { loft } from './craft.js';

// Each face has its own section curves. The short chin, bridge of the nose and
// round cheeks are part of the solid. The painted features use this same surface
// in profile and during a blink, just as on a glazed figurine.
const profiles = {
  whale: [
    [-0.333, 0, 0, 0.202],
    [-0.315, 0.132, 0.136, 0.202],
    [-0.272, 0.258, 0.222, 0.185],
    [-0.207, 0.339, 0.275, 0.182],
    [-0.122, 0.388, 0.33, 0.143],
    [0.005, 0.413, 0.366, 0.1],
    [0.152, 0.408, 0.37, 0.061],
    [0.289, 0.335, 0.308, 0.031],
    [0.394, 0.228, 0.208, 0.009],
    [0.464, 0.0, 0.0, 0.0],
  ],
  penguin: [
    [-0.35, 0.0, 0.0, 0.161],
    [-0.331, 0.142, 0.13, 0.186],
    [-0.288, 0.282, 0.23, 0.155],
    [-0.217, 0.38, 0.307, 0.136],
    [-0.136, 0.415, 0.336, 0.121],
    [-0.061, 0.424, 0.341, 0.112],
    [0.098, 0.419, 0.349, 0.084],
    [0.256, 0.372, 0.316, 0.043],
    [0.396, 0.24, 0.221, 0.016],
    [0.459, 0, 0, 0.0],
  ],
};
const artwork = new Map();

function eyePaint(blue) {
  if (artwork.has(blue)) return artwork.get(blue);
  const painted = canvasTexture(1024, 512, (ctx) => {
    const ink = blue ? '#291d36' : '#342426';
    function path(d, c) {
      ctx.fillStyle = c;
      const p = new Path2D(d);
      ctx.fill(p);
      return p;
    }
    function oval(x, y, a, b, c, angle = 0) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(x, y, a, b, angle, 0, Math.PI * 2);
      ctx.fill();
    }
    function gradient(y, z, ...stops) {
      const g = ctx.createLinearGradient(0, y, 0, z);
      stops.forEach((colour, i) => g.addColorStop(i / (stops.length - 1), colour));
      return g;
    }
    // Draw from the tear duct outward. Catch lights are on the same side of
    // both irises. The two halves of the texture stay within separate margins.
    for (const sign of [-1, 1]) {
      ctx.save();
      ctx.translate(512 + sign * 256, 256);
      ctx.scale(sign * 2, 2);
      if (blue) {
        path('M-85 -81 Q-21 -130 69 -94 Q-8 -118 -85 -81', '#534071');
        path('M-51 -70 Q0 -87 52 -68 Q-1 -80 -51 -70', '#d48175');
      } else {
        path('M-64 -83 Q-17 -104 74 -87 Q-6 -110 -64 -83', '#453136');
        path('M-68 -62 Q-13 -72 59 -62 Q-29 -67 -68 -62', '#bc7764');
      }
      const outline = blue
        ? 'M-83 7 C-80 -70 27 -91 87 -22 C82 32 52 67 -6 68 Q-69 64 -83 7'
        : 'M-87 -22 Q-69 -54 78 -39 C86 12 67 60 -1 64 C-66 63 -77 28 -87 -22';
      const sclera = path(outline, gradient(-40, 37, '#997583', '#f5e4e2', '#fffefa'));
      ctx.save();
      ctx.clip(sclera);
      if (blue) {
        oval(-4, 5, 59, 73, '#1d2043');
        oval(-4, 5, 54, 70, gradient(-38, 70, '#1b2352', '#375398', '#4a93d6', '#8bdcff'));
        oval(-4, 39, 47, 32, gradient(14, 64, '#3f83cb', '#99d6fa'));
        oval(-4, 0, 14, 26, '#121936');
        oval(-1, 56, 19, 13, '#ffe2c9');
        oval(-2, 62, 13, 8, '#fff3e1');
        oval(29 * sign, -32, 7, 6, '#d1ecff');
        oval(-5 * sign, -30, 11.5, 11, '#fbfeff');
        oval(-50 * sign, 27, 7, 3.2, '#ffffff', sign * 0.34);
        oval(41 * sign, 36, 4, 2.7, '#ffffff', sign * -0.27);
      } else {
        oval(-3, -3, 58, 73, '#352a2d');
        oval(-3, -3, 54, 71, gradient(-31, 65, '#2a2329', '#63585a', '#928788', '#c3aaa0'));
        oval(-5, -6, 13, 24, '#30272b');
        oval(-1, 51, 27, 11, 'rgba(240,205,176,.28)');
        oval(-28 * sign, -20, 8, 7, '#fffaf3');
        oval(24 * sign, 36, 3.1, 3, '#fce2cd');
      }
      ctx.restore();
      if (blue) {
        path(
          'M-87 1 C-82 -46 -53 -73 -3 -75 Q32 -77 61 -61 L57 -76 Q76 -55 94 -52 L107 -62 Q101 -47 94 -42 L111 -44 L91 -23 C93 -5 83 14 71 28 L77 -8 Q64 -55 -1 -55 Q-58 -55 -87 1',
          ink,
        );
        path('M-50 -66 L-39 -78 L-42 -66 M25 -66 L22 -82 L36 -66', ink);
        path('M36 61 Q58 46 65 30 Q62 51 36 61', '#654354');
      } else {
        path(
          'M-87 -19 Q-89 -52 -55 -56 Q21 -60 65 -51 L67 -65 L78 -51 L97 -54 L89 -41 L103 -41 L84 -25 L67 16 L69 -24 Q25 -42 -55 -38 Q-76 -36 -87 -19',
          ink,
        );
        path('M-65 -43 L-46 -65 L-48 -44 M34 -49 L49 -62 L46 -46', ink);
        path('M-66 27 Q-61 43 -42 54 Q-62 48 -66 27', '#624854');
      }
      ctx.restore();
    }
  });
  artwork.set(blue, painted);
  return painted;
}

const glaze = `
varying vec3 enamel;
uniform sampler2D portrait;
uniform vec4 expression;
uniform vec4 eyes;
uniform vec4 smile;
float coverage(float d) {
  float aa=clamp(.62*fwidth(d),.0009,.012);
  return 1.-smoothstep(-aa,aa,d);
}
void portraitPaint(inout vec3 albedo) {
  float shut=expression.x;
  float act=expression.y;
  vec2 eye=enamel.xy-expression.zw;
  float fx=abs(eye.x)-eyes.x, fy=eye.y-eyes.y;
  // The penguin looks up at her die. Raise the brow and open the
  // flattened upper eyelid, leaving the lower lid in place.
  float lift=step(.17,eyes.x)*act;
  fy=(fy-.015*lift)/(1.+.22*lift);
  fy+=.011*lift*min(1.,fx*fx/.007);
  vec2 offset=vec2(fx*sign(eye.x),fy/max(.08,1.-shut));
  vec2 uv=.5+offset/eyes.zw;
  vec4 cell=texture2D(portrait,vec2((clamp(uv.x,.001,.999)+step(0.,eye.x))*.5,uv.y));
  float mask=step(.1,enamel.z)*step(abs(uv.x-.5),.5)*step(abs(uv.y-.5),.5);
  albedo=mix(albedo,cell.rgb,(1.-smoothstep(.68,.94,shut))*mask*cell.a);
  float lid=abs(fy+.004+.012*pow(abs(fx)/.08,2.))-.007;
  float count=smoothstep(.6,.93,shut)*coverage(max(abs(fx)-.08,lid))*step(.1,enamel.z);
  albedo=mix(albedo,vec3(.04,.02,.04),count);
  // A shallow smile, or a small pout. When the skill starts the corners
  // widen and the open mouth reveals the tongue and an upper row of teeth.
  float w=mix(smile.x,smile.y,act);
  vec2 lip=vec2(enamel.x/w,enamel.y-smile.z+.013*act);
  float line=mix(smile.w,.016,act);
  float h=.0042+.061*act;
  float p=lip.x*lip.x;
  float shape=(lip.y-p*line)/h;
  float edge=(length(vec2(lip.x,shape))-1.)*h;
  float open=smoothstep(.11,.55,act);
  vec3 mouth=mix(vec3(.162,.046,.045),vec3(.275,.058,.054),open);
  float tongue=length(vec2(lip.x,(shape+.64)*1.39))-.88;
  mouth=mix(mouth,mix(vec3(.68,.126,.111),vec3(.99,.357,.24),smoothstep(-.2,.7,-shape)),open*coverage(tongue*h));
  float teeth=max(abs(lip.x)-.684,.649-shape-.154*p);
  mouth=mix(mouth,vec3(.99,.877,.73),open*coverage(teeth*h));
  albedo=mix(albedo,mouth,coverage(edge)*step(.294,enamel.z));
  float nose=length((enamel.xy-vec2(-.002,smile.z+.057))*vec2(.67,1.));
  albedo=mix(albedo,vec3(.97,.54,.415),.46*coverage(nose-.004)*step(.37,enamel.z));
}
`;

export function portrait(head, blue) {
  const rows = profiles[blue ? 'whale' : 'penguin'];
  const base = new T.Color(blue ? '#ffddc8' : '#ffdbc1'),
    rouge = new T.Color(blue ? '#ff8989' : '#f39375'),
    ear = new T.Color('#dda693');
  const { body } = loft(
    head,
    rows,
    (c, x, y, z) => {
      const blush = Math.hypot((abs(x) - (blue ? 0.267 : 0.285)) / 0.116, (y + 0.163) / 0.062);
      const shadow = smooth((abs(x) - 0.265) / 0.185) + smooth((y - 0.038) / 0.253);
      c.copy(base)
        .lerp(ear, Math.min(1, shadow * 0.44))
        .lerp(rouge, z > 0.152 ? 0.718 * smooth(1 - blush) : 0);
    },
    { steps: 8, sides: 88 },
  );
  const geo = body.geometry,
    position = geo.attributes.position;
  const point = vec();
  for (let i = 0; i < position.count; i++) {
    const { x, y, z } = point.fromBufferAttribute(position, i);
    if (z < 0.09) continue;
    const bump = (x0, y0, w, h) => Math.exp(-(((abs(x) - x0) / w) ** 2 + ((y - y0) / h) ** 2));
    const nose = bump(0, -0.158, 0.024, 0.021);
    const lens = bump(blue ? 0.158 : 0.178, -0.086, 0.104, 0.089);
    const jowl = bump(0.243, -0.183, 0.141, 0.083);
    position.setZ(i, z + 0.009 * nose + 0.009 * lens + 0.009 * jowl);
  }
  geo.computeVertexNormals();
  const expression = { value: new T.Vector4() };
  const mat = body.material;
  mat.specular.set('#19151d');
  mat.shininess = 42;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.expression = expression;
    shader.uniforms.portrait = { value: eyePaint(blue) };
    shader.uniforms.eyes = {
      value: blue ? new T.Vector4(0.161, -0.081, 0.279, 0.273) : new T.Vector4(0.178, -0.083, 0.294, 0.282),
    };
    shader.uniforms.smile = {
      value: blue
        ? new T.Vector4(0.049, 0.066, -0.222, 0.013)
        : new T.Vector4(0.035, 0.082, -0.227, -0.012),
    };
    shader.vertexShader =
      'varying vec3 enamel;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n enamel=position;');
    shader.fragmentShader =
      glaze +
      '\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\n portraitPaint(diffuseColor.rgb);',
        )
        .replace(
          '#include <opaque_fragment>',
          'outgoingLight = mix(outgoingLight, diffuseColor.rgb, .38);\n #include <opaque_fragment>',
        );
  };
  body.name = blue ? 'blue-porcelain' : 'charcoal-porcelain';
  body.receiveShadow = false;
  return ({ blink, act, t, step }) => {
    expression.value.set(
      blink,
      act,
      0.0026 * sin(1.679 * t) + 0.0023 * step - (blue ? 0.002 : 0.008) * act,
      (blue ? 0.008 : 0) * act + 0.0009 * cos(t * 1.68),
    );
  };
}
