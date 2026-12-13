import {
  T,
  pi,
  TAU,
  group,
  ball,
  cyl,
  lathe,
  pipe,
  rod,
  cube,
  ring,
  torus,
  bake,
  vec,
  sin,
  cos,
  abs,
  max,
  mix,
  smooth,
} from './kit.js';
import { loft, softNeck, hinge, expression, cream, sun, mitt } from './craft.js';

const belly = new T.Color('#ffe49b'),
  cheek = new T.Color('#ff995d');
const yellow = new T.Color('#ffcc32');
const fur = new T.Color('#ea994b'),
  glazeColor = new T.Color(cream);

// Ankle, toes and the upper leg are separate. Keep the sole on the board for
// the entire contact half of each stride, including when the hips are lowered.
export function legs(
  parent,
  { spread = 0.229, side = 0, height = 0.493, coat = sun, sole = mitt, width = 1, style = 'toes' } = {},
) {
  const webbed = style === 'flipper';
  const pair = [-1, 1].map((sign) => {
    const x = spread * sign;
    const thigh = loft(
      parent,
      webbed
        ? [
            [-0.5, 0, 0],
            [-0.449, 0.072, 0.071],
            [-0.366, 0.093, 0.092],
            [-0.142, 0.106, 0.107],
            [0.16, 0.131, 0.138, 0.014],
            [0.355, 0.122, 0.116, 0.006],
            [0.5, 0, 0],
          ]
        : [
            [-0.5, 0.102, 0.12],
            [-0.33, 0.13, 0.14],
            [0.01, 0.152, 0.168, 0.024],
            [0.31, 0.156, 0.169, 0.006],
            [0.47, 0.102, 0.102],
            [0.5, 0.0, 0],
          ],
      coat,
      { sides: 22, steps: 3 },
    ).body;
    const foot = group(parent, x, 0, side);
    foot.scale.setScalar(width);
    if (style === 'mary-jane') {
      // Short white socks, a curved instep strap and a brass button.
      lathe(
        foot,
        sole,
        [
          [0, 0.005],
          [0.098, 0.005],
          [0.131, 0.027],
          [0.128, 0.089],
          [0.098, 0.102],
          [0, 0.106],
        ],
        0,
        0,
        0.041,
        25,
      ).scale.z = 1.286;
      ball(foot, coat, 0, 0.118, 0.025, 0.112, 0.082, 0.133, 19);
      pipe(
        foot,
        sole,
        [
          [-0.111, 0.09, 0.095],
          [-0.072, 0.155, 0.103],
          [0, 0.17, 0.112],
          [0.072, 0.155, 0.103],
          [0.111, 0.09, 0.095],
        ],
        0.016,
        17,
        7,
      );
      ball(foot, '#e4bb70', sign * 0.099, 0.143, 0.106, 0.019, 0.018, 0.016, 12);
    } else if (style === 'boot') {
      lathe(
        foot,
        sole,
        [
          [0.015, 0.004],
          [0.132, 0.008],
          [0.161, 0.032],
          [0.162, 0.108],
          [0.122, 0.158],
          [0.082, 0.213],
          [0.0, 0.216],
        ],
        0,
        0,
        0.027,
        22,
      ).scale.z = 1.176;
      cyl(foot, '#653825', 0, 0.023, 0.031, 0.16, 0.15, 0.044, 22).scale.z = 1.19;
      ring(foot, sole, 0, 0.149, 0.029, 0.121, 0.022, 24);
    } else if (webbed) {
      // The foot is a single soft webbed boot. A continuous sole also
      // reads correctly when the character turns it towards the camera.
      const feet = loft(
        foot,
        [
          [0.002, 0.001, 0.001, 0.058],
          [0.002, 0.126, 0.171, 0.058],
          [0.013, 0.156, 0.196, 0.061],
          [0.043, 0.164, 0.208, 0.063],
          [0.084, 0.166, 0.205, 0.064],
          [0.129, 0.157, 0.183, 0.047],
          [0.168, 0.127, 0.118, -0.003],
          [0.212, 0.103, 0.089, -0.019],
          [0.241, 0.001, 0.001, -0.024],
        ],
        (c, x, y) => c.set(y < 0.016 ? '#eca62b' : sole),
        {
          sides: 64,
          steps: 4,
          flute: (angle, t) =>
            1 + Math.max(0, cos(angle)) ** 4 * 0.098 * cos(12 * angle) * smooth((0.785 - t) / 0.3),
        },
      );
      feet.body.material.userData.bake = true;
    } else {
      ball(foot, sole, 0, 0.094, 0.045, 0.146, 0.096, 0.207, 18);
      for (let j = -1; j <= 1; j++)
        ball(foot, sole, 0.087 * j, 0.067, 0.191 - 0.029 * abs(j), 0.063, 0.071, 0.112, 12);
    }
    bake(foot);
    return { thigh, foot, x };
  });
  const delta = vec(),
    up = vec(0, 1, 0);
  return (pose, { lower = 0, kick = 0, lateral = 0, behind = 0, phase = 0, lift = 0 } = {}) => {
    for (const [i, { thigh, foot, x }] of pair.entries()) {
      const step = pose.feet[(i + phase) % 2];
      const forward = step.z + (i === 0 ? kick * 0.448 : 0);
      const raise = step.lift + (i === 0 ? kick * 0.101 : 0) + 0.112 * max(0, step.ankle);
      foot.position.set(x, raise + lift, side + forward);
      foot.rotation.x = step.ankle - kick * (i === 0 ? 0.513 : 0);
      foot.rotation.y = (i ? 1 : -1) * 0.091;
      // Anchor the leg inside the rotating instep, even at maximum kick.
      const pitch = webbed ? foot.rotation.x : 0;
      const bottom = (webbed ? 0.094 : 0.129) * width * cos(pitch) + raise;
      const ankleZ = forward + 0.094 * width * sin(pitch);
      delta.set(lateral - 0.09 * x, height - lower - bottom, behind - ankleZ);
      thigh.position.set(x + 0.5 * delta.x, bottom + 0.5 * delta.y + lift, side + ankleZ + delta.z * 0.5);
      thigh.scale.set(width, Math.max(0.079, delta.length()), width);
      thigh.quaternion.setFromUnitVectors(up, delta.normalize());
    }
  };
}

function paws(p, coat, glove, { x = 0.432, y = 1.044, length = 1 } = {}) {
  const arms = [-1, 1].map((s) => {
    const arm = group(p, s * x, y, 0.031);
    pipe(
      arm,
      coat,
      [
        [0, 0, 0],
        [s * 0.088, -0.149, 0.09],
        [s * 0.084, -0.296, 0.228],
        [0.018 * s, -0.349, 0.341],
        [-s * 0.077, -0.378, 0.406],
      ],
      [0.097, 0.133, 0.129, 0.11, 0.088],
      19,
      13,
    );
    ball(arm, coat, 0, 0, 0, 0.106, 0.117, 0.111, 16);
    const hand = group(arm, -s * 0.113, -0.376, 0.412);
    hand.rotation.y = -s * 0.275;
    ball(hand, glove, 0, 0, 0, 0.111, 0.109, 0.091, 18);
    ball(hand, glove, -s * 0.041, 0.074, 0.012, 0.097, 0.056, 0.064, 13);
    for (let i = -1; i <= 1; i++) {
      const f = ball(
        hand,
        glove,
        -s * (0.083 - 0.022 * abs(i)),
        -0.025 + 0.055 * i,
        0.048,
        0.091,
        0.04,
        0.05,
        12,
      );
      f.rotation.z = -0.144 * s * i;
    }
    bake(arm);
    arm.scale.setScalar(length);
    return arm;
  });
  return ({ t, feet, laugh, walk, act }, special = 0) => {
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1,
        a = arms[i];
      a.rotation.order = 'YXZ';
      const press = laugh.hold;
      a.rotation.y = -sign * (-0.233 + 0.611 * press + 0.056 * walk);
      a.rotation.x =
        0.023 + 0.038 * sin(t * 2.6) + feet[i].arm * 0.508 - 0.138 * press - 0.112 * special * act;
      a.rotation.z = sign * special * act * 0.212;
      a.position.x = sign * (x - 0.017 * press);
      a.position.z = 0.024 + 0.068 * press;
      a.position.y = y + 0.021 * sin(t * 2.312) + 0.009 * press + 0.056 * special * act;
    }
  };
}

// A rounded continuous silhouette, the cream bib and glaze are painted on the skin itself.
function traveller(parent, mouse, seat) {
  const { joint: hips, content: body } = hinge(parent, 0, 0.492, 0);
  const { joint: head, content: face } = hinge(body, 0, 1.045, 0.0);
  const rows = [
    [0.241, 0.014, 0.021],
    [0.262, 0.245, 0.244],
    [0.327, 0.408, 0.379],
    [0.492, 0.537, 0.476],
    [0.689, 0.587, 0.511, 0.012],
    [0.895, 0.552, 0.486, 0.009],
    [1.075, 0.485, 0.438, 0.004],
    [1.223, 0.409, 0.395, 0.02],
    [1.395, 0.37, 0.361, 0.062],
    [1.541, 0.351, 0.341, 0.079],
    [1.673, 0.288, 0.281, 0.078],
    [1.765, 0.18, 0.177, 0.066],
    [1.803, 0.089, 0.097, 0.062],
    [1.811, 0, 0, 0.061],
  ];
  const skin = loft(
    body,
    rows,
    (color, x, y, z) => {
      const f = z > 0.02;
      const spot = f && !mouse ? smooth((1.063 - Math.hypot(x / 0.428, (y - 0.653) / 0.394)) / 0.113) : 0;
      const rosiness = f ? smooth(1 - Math.hypot((abs(x) - 0.265) / 0.094, (y - 1.349) / 0.055)) : 0;
      color
        .copy(yellow)
        .lerp(belly, spot)
        .lerp(cheek, 0.367 * rosiness);
    },
    { sides: 88, steps: 6 },
  );
  const flex = softNeck(skin.body, 1.045, 0.74, 1.159);
  const express = expression(face, skin, { eyes: [0.193, 1.49, 0.075], mouthY: 1.362, mouthWidth: 0.204 });
  const walk = legs(parent, { spread: 0.247, sole: mouse ? sun : mitt });
  const hands = paws(body, sun, mouse ? '#e8a523' : mitt, { x: 0.397, y: 1.052 });
  let tail,
    ears = [],
    hat;
  if (mouse) {
    for (const s of [-1, 1]) {
      const joint = group(head, s * 0.291, 0.569, 0.011);
      const ear = group(joint, s * 0.239, 0.199, -0.04);
      ear.rotation.y = s * 0.42;
      ball(ear, sun, 0, 0, 0, 0.347, 0.366, 0.137, 28);
      ball(ear, '#ffaf76', 0, -0.013, 0.064, 0.279, 0.294, 0.096, 26);
      torus(ear, '#ffdb5e', 0, 0.0, 0.09, 0.288, 0.035, 36);
      bake(ear);
      ears.push(joint);
    }
    tail = group(body, 0, 0.463, -0.36);
    pipe(
      tail,
      sun,
      [
        [0, 0, 0],
        [0.258, -0.189, -0.286],
        [0.67, -0.218, -0.305],
        [0.976, -0.016, -0.255],
        [1.245, 0.007, -0.17],
        [1.374, -0.096, -0.115],
      ],
      [0.082, 0.063, 0.052, 0.041, 0.029, 0.013],
      32,
      10,
    );
    // Tiny cross-body seed pouch.
    const pouch = group(body, 0.314, 0.766, -0.365);
    pouch.rotation.y = -0.416;
    cube(pouch, '#935033', 0, 0, 0, 0.337, 0.302, 0.194, 0.069);
    cube(pouch, seat, 0, 0.047, -0.052, 0.336, 0.186, 0.14, 0.051);
    ball(pouch, '#ffc141', 0, -0.026, -0.129, 0.038);
    bake(pouch);
  } else {
    hat = explorerHat(head, seat);
    const pack = group(body, 0, 0.869, -0.45);
    cube(pack, '#814126', 0, 0, 0.026, 0.594, 0.568, 0.299, 0.119, 3);
    cube(pack, '#bc7331', 0, 0.11, -0.047, 0.608, 0.298, 0.229, 0.077, 3);
    for (const sign of [-1, 1]) {
      cube(pack, '#6d4129', sign * 0.165, 0, -0.149, 0.057, 0.376, 0.062, 0.03);
      cube(pack, '#f7bb5a', sign * 0.165, -0.034, -0.176, 0.113, 0.111, 0.028, 0.014);
      pipe(
        pack,
        '#8c4c2a',
        [
          [sign * 0.168, 0.241, -0.01],
          [sign * 0.294, 0.268, 0.177],
          [sign * 0.348, 0.136, 0.397],
          [sign * 0.389, -0.089, 0.362],
          [sign * 0.234, -0.211, 0.181],
        ],
        0.035,
        16,
        7,
      );
    }
    bake(pack);
  }
  return (pose) => {
    const { laugh, t, step, bounce, walk: walking, act } = pose;
    // Legs compress, the upper spine folds, the head lags the shoulders slightly.
    const dip = 0.075 * max(0, laugh.bend);
    hips.position.y = 0.492 - dip + bounce + 0.011 * sin(t * 2.631) + 0.057 * act;
    hips.position.x = -0.076 * step - 0.084 * laugh.lean;
    hips.rotation.set(
      0.09 * walking + 0.322 * laugh.bend + 0.02 * sin(t * 2.26),
      -0.209 * laugh.amp + 0.104 * step + 0.06 * sin(t * 1.728),
      0.042 * step + 0.028 * sin(t * 1.775) + laugh.lean * 0.786,
      'YXZ',
    );
    head.rotation.set(
      -0.035 * walking + 0.113 * laugh.bend - 0.076 * laugh.amp + 0.024 * cos(t * 2.378),
      0.046 * cos(t * 2.26) - 0.151 * laugh.lean,
      0.326 * laugh.lean - 0.054 * step,
      'YXZ',
    );
    flex(head.rotation);
    if (hat) {
      hat.rotation.z = 0.082 - 0.049 * laugh.amp + 0.051 * step;
      hat.rotation.x = -0.214 - 0.086 * laugh.bend + 0.018 * sin(3.28 * t);
    }
    if (tail) {
      tail.rotation.y = 0.423 * sin(3.916 * t) + 0.186 * act;
      tail.rotation.x = 0.157 * cos(3 * t) + 0.159 * step;
      ears.forEach(
        (e, i) => (e.rotation.z = (i ? 1 : -1) * (0.064 * sin(3.56 * t) + 0.24 * act + 0.125 * step)),
      );
    }
    hands(pose, mouse ? 1 : 0);
    express(pose, mouse ? 0.38 : 0);
    walk(pose, { lower: dip - bounce, lateral: hips.position.x });
  };
}

function explorerHat(parent, seat) {
  const hat = group(parent, -0.011, 0.646, 0.043);
  lathe(
    hat,
    '#d69546',
    [
      [0, -0.013],
      [0.371, -0.024],
      [0.491, -0.001],
      [0.492, 0.022],
      [0.375, 0.047],
      [0.292, 0.059],
      [0.266, 0.19],
      [0.179, 0.254],
      [0.0, 0.278],
    ],
    0,
    0,
    0,
    40,
  );
  ring(hat, '#f9cf83', 0, 0.012, 0, 0.489, 0.017, 40);
  cyl(hat, seat, 0, 0.089, 0, 0.293, 0.305, 0.077, 40);
  cube(hat, '#ffcf59', -0.036, 0.089, 0.301, 0.129, 0.102, 0.025, 0.013);
  cube(hat, '#70412d', -0.036, 0.089, 0.314, 0.084, 0.052, 0.016, 0.006);
  for (const sign of [-1, 1])
    for (let i = 0; i < 2; i++) {
      const a = (0.695 + 0.36 * i) * sign;
      ball(hat, '#78402d', sin(a) * 0.268, 0.156, cos(a) * 0.268, 0.021, 0.021, 0.018, 10);
    }
  ball(hat, '#159369', 0.282, 0.215, 0.039, 0.071, 0.178, 0.037, 16).rotation.z = -0.599;
  rod(hat, '#e3e983', [0.194, 0.074, 0.077], [0.368, 0.371, 0.062], 0.009);
  bake(hat);
  return hat;
}

export function family(id, parent, seat) {
  if (id === 'frog' || id === 'naishu') return traveller(parent, id === 'naishu', seat);
  if (id === 'naidan' || id === 'naichong') return oval(parent, id === 'naichong');
  if (id === 'naigou') return puppy(parent, seat);
  if (id === 'naicha') return tea(parent, seat);
  throw new Error('未知旅伴 ' + id);
}

function oval(parent, bug) {
  const { joint, content } = hinge(parent, 0, bug ? 0.169 : 0, 0);
  const coat = new T.Color('#ef4329');
  let animate;
  if (bug) {
    const rows = [
      [0.105, 0, 0],
      [0.133, 0.329, 0.35],
      [0.246, 0.514, 0.505],
      [0.473, 0.659, 0.618],
      [0.74, 0.709, 0.665],
      [1.041, 0.654, 0.601],
      [1.292, 0.51, 0.501],
      [1.454, 0.346, 0.371],
      [1.54, 0.175, 0.203],
      [1.566, 0, 0],
    ];
    const body = loft(content, rows, coat, { sides: 62, steps: 5 });
    body.body.material.name = 'caterpillar';
    body.body.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float y=vOriginal.y-.092*(vOriginal.z-.22);
        float line=.5+.5*cos((y-.542)*20.86);
        float band=smoothstep(.441,.507,line)*(1.-smoothstep(1.089,1.119,y));
        float f=length(vec2(vOriginal.x/.413, (vOriginal.y-1.062)/.316));
        float faceArea=step(.1,vOriginal.z)*(1.-smoothstep(.992,1.016,f));
        float ring=step(.1,vOriginal.z)*(1.-smoothstep(1.015,1.066,f));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.568,.029),band);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.864,.297,.018),ring);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.644,.039),faceArea);
      `,
      );
    };
    const express = expression(content, body, {
      eyes: [0.174, 1.113, 0.067],
      mouthY: 0.973,
      mouthWidth: 0.172,
    });
    const tuft = group(content, 0, 1.528, 0),
      legs = [];
    for (const side of [-1, 1]) {
      for (let i = -1; i <= 1; i++) {
        const x = (0.36 - 0.147 * i) * side;
        const toe = group(parent, x, 0, 0.326 * i);
        ball(toe, '#f44e39', 0, 0.091, 0.01, 0.128, 0.098, 0.151, 14);
        ball(toe, '#f35b32', 0.03 * side, 0.127, 0.094, 0.084, 0.071, 0.084, 11);
        bake(toe);
        legs.push({ side, i, toe });
      }
    }
    for (let i = -1; i <= 1; i++)
      pipe(
        tuft,
        '#e43a28',
        [
          [i * 0.067, 0, 0],
          [i * 0.119, 0.129 - 0.061 * abs(i), -0.022],
          [i * 0.186, 0.189 - 0.044 * abs(i), 0.044],
          [i * 0.215, 0.198 - 0.049 * abs(i), 0.078],
        ],
        [0.043, 0.052, 0.041, 0.004],
        13,
        8,
      );
    bake(tuft);
    animate = (pose) => {
      const { t, act, walk, laugh, phase } = pose;
      tuft.rotation.set(0.162 * sin(t * 4.34) + 0.32 * act, 0, 0.179 * cos(t * 4.123));
      for (const { side, i, toe } of legs) {
        const u = phase + i * 0.325 + (side === 1 ? 0.5 : 0);
        toe.position.y = walk * 0.087 * max(0, sin(u * TAU));
        toe.position.z = 0.326 * i + 0.142 * walk * cos(u * TAU);
      }
      express(pose, 0.698);
      joint.position.y = 0.169 + 0.014 * sin(t * 3.456) + 0.037 * abs(pose.step) + 0.029 * act;
      joint.rotation.y = 0.05 * sin(t * 1.62) + act * 0.299 * sin(t * 5.122) - laugh.lean;
    };
  } else {
    const shape = loft(
      content,
      [
        [0, 0, 0],
        [0.011, 0.206, 0.193],
        [0.065, 0.342, 0.326],
        [0.187, 0.453, 0.439],
        [0.389, 0.535, 0.51],
        [0.578, 0.551, 0.529],
        [0.804, 0.511, 0.507],
        [1.06, 0.417, 0.421],
        [1.192, 0.319, 0.327],
        [1.27, 0.202, 0.216],
        [1.312, 0.106, 0.117],
        [1.325, 0, 0],
      ],
      (c, x, y, z) => c.copy(yellow).lerp(belly, smooth((0.364 - y) * 3) * 0.175),
      { sides: 72, steps: 6 },
    );
    const express = expression(content, shape, {
      eyes: [0.199, 0.916, 0.066],
      mouthY: 0.753,
      mouthWidth: 0.177,
    });
    animate = (pose) => {
      const { act, walk, t, laugh } = pose;
      express(pose, 0.522);
      joint.position.y = 0.016 * act + 0.085 * walk + 0.064 * abs(laugh.lean);
      joint.rotation.y = 0.063 * sin(t * 2.64);
      joint.rotation.z += act * 0.623 * sin(t * 4.675);
    };
  }
  return (pose) => {
    const { t, walk, step, laugh, act } = pose;
    joint.rotation.x = 0.028 * cos(t * 2.463) + 0.258 * laugh.bend + 0.113 * walk;
    joint.rotation.z = laugh.lean + 0.091 * step + 0.022 * sin(2.91 * t);
    const squeeze = 0.037 * sin(t * 2.934) + 0.018 * act + 0.045 * laugh.bend;
    joint.scale.set(1 + squeeze * 0.26, 1 - squeeze * 0.5, 1 + squeeze * 0.26);
    animate(pose);
  };
}

function tea(parent, seat) {
  const { joint, content } = hinge(parent, 0, 0.373, 0);
  const cup = loft(
    content,
    [
      [0.287, 0, 0],
      [0.294, 0.369, 0.369],
      [0.321, 0.469, 0.469],
      [0.384, 0.516, 0.516],
      [0.548, 0.536, 0.536],
      [1.368, 0.603, 0.603],
      [1.446, 0.609, 0.609],
      [1.481, 0.599, 0.599],
      [1.498, 0.581, 0.581],
    ],
    (c, x, y) => c.copy(fur).lerp(glazeColor, 0.073 + 0.138 * y),
    { sides: 76, steps: 5 },
  );
  const china = '#f3b462',
    glaze = '#ffce80';
  const top = group(content);
  ring(top, glaze, 0, 1.478, 0, 0.565, 0.041, 56);
  const inside = cyl(top, '#c87c39', 0, 1.364, 0, 0.539, 0.519, 0.223, 48);
  inside.material = new T.MeshPhongMaterial({ color: '#cb793c', side: T.BackSide });
  const liquid = group(content, 0, 1.389, 0);
  const surface = new T.MeshPhongMaterial({ color: '#97502a', shininess: 107, specular: 0x57301e });
  cyl(liquid, surface, 0, -0.033, 0, 0.539, 0.515, 0.059, 58);
  ring(liquid, '#d5864b', 0, -0.012, 0, 0.51, 0.019, 48);
  const pearls = [];
  for (let k = 0; k < 9; k++) {
    const a = k * 2.39,
      r = 0.192 + 0.201 * sin(4.19 * k);
    pearls.push(
      ball(liquid, k % 3 ? '#ffdc95' : '#422120', r * sin(a), -0.016, r * cos(a), 0.046, 0.024, 0.052, 10),
    );
  }
  pipe(
    top,
    china,
    [
      [0.539, 1.272, 0],
      [0.724, 1.329, 0],
      [0.907, 1.278, 0],
      [0.995, 1.059, 0],
      [0.921, 0.811, 0],
      [0.756, 0.68, 0],
      [0.486, 0.662, 0],
    ],
    [0.118, 0.103, 0.105, 0.109, 0.112, 0.103, 0.076],
    38,
    14,
  );
  ring(top, china, 0, 0.334, 0, 0.449, 0.037, 40);
  const eyes = expression(content, cup, { eyes: [0.204, 1.035, 0.065], mouthY: 0.861, mouthWidth: 0.207 });
  const feet = legs(parent, { height: 0.456, sole: '#573526', coat: china, style: 'boot', width: 0.967 });
  const arms = [];
  for (const side of [-1, 1]) {
    const arm = group(content, side * 0.431, 0.961, 0.264);
    const x = side;
    pipe(
      arm,
      china,
      [
        [0, 0, 0],
        [x * 0.117, -0.094, 0.044],
        [x * 0.159, -0.233, 0.111],
        [x * 0.129, -0.304, 0.165],
      ],
      [0.087, 0.108, 0.111, 0.093],
      17,
      11,
    );
    ball(arm, '#654026', x * 0.104, -0.339, 0.189, 0.117, 0.123, 0.112, 16);
    ball(arm, '#714c35', x * 0.026, -0.318, 0.223, 0.064, 0.073, 0.078, 14);
    bake(arm);
    arms.push(arm);
    const points = [
      [0.134, 1.189],
      [0.201, 1.21],
      [0.268, 1.191],
    ].map(([x, y]) => [side * x, y, cup.front(x, y) + 0.01]);
    pipe(top, '#88532b', points, [0.01, 0.014, 0.009], 10, 7);
  }
  // Painted signature on the base follows the seat colour, even when the cup hops.
  ring(top, seat, 0, 0.368, 0, 0.49, 0.016, 40);
  bake(top);
  return (pose) => {
    const { t, walk, laugh, act, step } = pose;
    eyes(pose, 0.651);
    feet({ ...pose, feet: pose.feet.map((f) => ({ ...f, z: 0.08 * f.z, lift: 0, ankle: 0 })) });
    joint.rotation.set(
      0.061 * walk + 0.021 * sin(t * 2.6) + 0.234 * laugh.bend,
      0.08 * sin(2.1 * t),
      -0.087 * step + laugh.lean + 0.145 * act * sin(t * 6),
    );
    joint.position.y = 0.373 + 0.011 * sin(t * 2.542) + 0.029 * act;
    liquid.rotation.x = -joint.rotation.x * 0.39 + 0.072 * walk * sin(t * 15.19);
    liquid.rotation.z = -joint.rotation.z * 0.38 + 0.086 * step;
    for (const [j, p] of pearls.entries()) {
      p.position.y = -0.015 + 0.007 * sin(t * 2 + j) + 0.184 * act * max(0, sin(t * 7.83 + j)) ** 4;
    }
    for (const [i, a] of arms.entries()) {
      const sign = i ? 1 : -1;
      a.rotation.x = -0.185 * walk + 0.076 * sin(t * 2.94) - 0.367 * laugh.hold - 0.679 * act;
      a.rotation.y = -sign * 0.916 * laugh.hold;
      a.rotation.z = sign * (0.37 * walk + 0.34 * act - 0.613 * laugh.hold);
      a.position.z = 0.267 + 0.146 * laugh.hold;
    }
  };
}

function puppy(model, seat) {
  const parent = group(model);
  const { joint, content } = hinge(parent, 0, 0.549, 0);
  loft(
    content,
    [
      [0.242, 0.001, 0.001],
      [0.314, 0.292, 0.383],
      [0.433, 0.411, 0.596],
      [0.606, 0.476, 0.659],
      [0.808, 0.454, 0.621],
      [0.943, 0.342, 0.453],
      [1.062, 0.166, 0.239],
      [1.081, 0, 0],
    ],
    (c, x, y, z) => c.copy(yellow).lerp(belly, smooth((0.604 - y) * 6) * smooth((z + 0.29) * 5)),
    { sides: 44 },
  );
  const head = group(content, 0, 1.007, 0.462);
  const shape = loft(
    head,
    [
      [-0.413, 0, 0],
      [-0.373, 0.233, 0.269, 0.063],
      [-0.259, 0.399, 0.391, 0.087],
      [-0.064, 0.476, 0.473, 0.115],
      [0.125, 0.46, 0.425, 0.081],
      [0.284, 0.363, 0.355, 0.039],
      [0.413, 0.229, 0.219, 0.036],
      [0.462, 0.104, 0.123, 0.026],
      [0.475, 0, 0, 0.025],
    ],
    sun,
    { sides: 76, steps: 7 },
  );
  const eyes = expression(head, shape, { eyes: [0.182, 0.087, 0.061], mouthY: -0.079, mouthWidth: 0.234 });
  const ears = [];
  for (const side of [-1, 1]) {
    const ear = group(head, side * 0.262, 0.354, 0.023);
    loft(
      ear,
      [
        [-0.524, 0.02, 0.011, 0.031, 0.192 * side],
        [-0.485, 0.074, 0.111, 0.054, 0.221 * side],
        [-0.352, 0.097, 0.169, 0.081, 0.231 * side],
        [-0.156, 0.094, 0.151, 0.05, 0.163 * side],
        [-0.026, 0.073, 0.097, 0.011, 0.032 * side],
        [0.0, 0.0, 0.0],
      ],
      '#a56436',
      { sides: 26, steps: 5 },
    );
    ears.push(ear);
  }
  const tail = group(content, 0, 0.652, -0.444);
  pipe(
    tail,
    sun,
    [
      [0, 0, 0],
      [0.116, 0.159, -0.265],
      [0.097, 0.382, -0.312],
      [0.106, 0.482, -0.251],
    ],
    [0.098, 0.119, 0.095, 0.032],
    18,
    10,
  );
  ball(tail, cream, 0.108, 0.465, -0.253, 0.063, 0.078, 0.077);
  bake(tail);
  const collar = ring(content, '#b54c25', 0, 0.693, 0.411, 0.404, 0.065, 35);
  collar.rotation.x = pi * 0.5 + 0.427;
  ball(content, seat, 0, 0.487, 0.768, 0.07, 0.092, 0.035, 15);
  const front = legs(parent, { height: 0.615, side: 0.369, spread: 0.268, width: 1.08 });
  const back = legs(parent, { height: 0.638, side: -0.409, spread: 0.258, width: 1.115 });
  return (pose) => {
    const { laugh, t, step, bounce, walk, act } = pose;
    const down = act * 0.139 + 0.097 * max(0, laugh.bend);
    eyes(pose, 0.823);
    joint.position.y = 0.549 + 0.013 * sin(t * 2.98) + bounce * 0.817 - down;
    parent.rotation.y = -0.158 + 0.061 * sin(2 * t);
    joint.rotation.z = 0.041 * step + 0.462 * laugh.lean;
    joint.rotation.x = 0.096 * laugh.bend - 0.087 * act;
    head.rotation.set(
      0.2 * laugh.bend - 0.239 * laugh.amp - 0.09 * walk + 0.035 * cos(3 * t),
      0.061 * sin(t * 2.354),
      0.049 * step + 0.556 * laugh.lean + 0.274 * act,
    );
    tail.rotation.y = (0.429 + 0.426 * act) * sin(t * (act ? 14.55 : 7.72));
    for (let i = 0; i < 2; i++)
      ears[i].rotation.z = (i ? 1 : -1) * (0.064 * walk + 0.098 * abs(step) + 0.102 * act);
    front(pose, { lower: down - bounce * 0.817 });
    back(pose, { lower: down - bounce * 0.817, phase: 1 });
  };
}
