import {
  T,
  group,
  mesh,
  pi,
  ball,
  cube,
  ring,
  cyl,
  pipe,
  rod,
  surface,
  smooth,
  sin,
  cos,
  plaque,
  repaintPlaque,
  canvasTexture,
  bake,
} from './kit.js';
import { archway, porthole, balustrade, ridgeTiles, lagoonGlass, skylight, candle } from './joinery.js';
import { SEATS } from '../park.js';

const ink = '#133f38',
  gold = '#ffc056',
  ivory = '#fff0bd',
  wood = '#91502e';

// One footprint, six local rooflines. Floors and the studs on the fascia show level from two angles.
function propertyModel(tower, t, n, color) {
  const roof = n * 0.316;
  const walls = ['#ffdf9f', '#b56834', '#f1a84c', '#475267', '#ebfff1', '#c9c2f5'];
  const trim = ['#f58034', '#197355', '#8f4327', '#ff6a26', '#246999', '#6351a4'];
  const rim = trim[t.group],
    facade = walls[t.group];
  for (let i = 0; i < n; i++) {
    const y = 0.158 + i * 0.316;
    if (t.group === 4) {
      cyl(tower, i % 2 ? '#ff7050' : ivory, 0, y, 0, 0.312, 0.333, 0.329, 12);
      cyl(tower, rim, 0, y + 0.139, 0, 0.34, 0.34, 0.044, 12);
    } else {
      cube(tower, facade, 0, y, 0, 0.61, 0.325, 0.59, 0.04);
      cube(tower, rim, 0, y + 0.129, 0, 0.655, 0.061, 0.64, 0.025);
      for (const x of [-1, 1]) cube(tower, wood, x * 0.275, y, 0.305, 0.042, 0.32, 0.048);
    }
    const light = (i + t.id) % 3 ? lagoonGlass : candle;
    if (!i) {
      archway(tower, 0, y - 0.004, t.group === 4 ? 0.326 : 0.303, 0.197, 0.267, {
        frame: ink,
        door: true,
        light,
      });
      for (const s of [-1, 1]) {
        const x = s * 0.203;
        const z = t.group === 4 ? 0.247 : 0.323;
        cube(tower, wood, x, y + 0.018, z, 0.057, 0.115, 0.056);
        cube(tower, candle, x, y + 0.016, z + 0.023, 0.042, 0.076, 0.037);
      }
      cube(tower, '#f6c987', 0, 0.051, 0.362, 0.289, 0.049, 0.106, 0.014);
    } else if (t.group === 4) {
      for (const k of [-1, 1])
        porthole(tower, 0.126 * k, y, 0.289, 0.097, ink, light).rotation.y = k * 0.404;
    } else if (t.group === 1 || t.group === 0 || t.group === 5) {
      for (const k of [-1, 1])
        archway(tower, 0.122 * k, y - 0.009, 0.298, 0.161, 0.216, { light, frame: ink });
      if ((i === n - 1 || (i % 2 && t.group === 1)) && !t.meal)
        balustrade(tower, 0, y - 0.13, 0.387, 0.576, 0.092, 5, wood, ivory);
    } else {
      // Vertical, deeply recessed windows on the canyon towers. Horizontal
      // copper-framed strip windows distinguish the geothermal lodges.
      if (t.group === 2) {
        for (const k of [-1, 0, 1]) {
          cube(tower, wood, k * 0.164, y, 0.301, 0.117, 0.215, 0.041);
          cube(tower, light, k * 0.164, y, 0.324, 0.079, 0.167, 0.023);
          cube(tower, ivory, k * 0.164, y + 0.082, 0.344, 0.112, 0.042, 0.046);
        }
      } else {
        cube(tower, ink, 0, y, 0.309, 0.493, 0.169, 0.043);
        for (let k = -1; k <= 1; k++) cube(tower, light, k * 0.149, y, 0.33, 0.125, 0.119, 0.021);
        cube(tower, '#ed9950', 0, y - 0.093, 0.319, 0.515, 0.026, 0.05);
      }
    }
    for (const k of [-1, 1]) {
      const wing = group(tower, k * (t.group === 4 ? 0.318 : 0.302), y, 0);
      wing.rotation.y = (k * pi) / 2;
      if (t.group === 1) {
        for (const d of [-1, 1])
          rod(wing, wood, [d * 0.234, -0.141, 0], [-d * 0.231, 0.122, 0], 0.018, 0.019, 6);
      } else if (t.group === 4 || t.group === 5) {
        porthole(wing, 0, 0, 0, 0.087, t.group === 4 ? ink : rim, skylight);
      } else {
        cube(wing, wood, 0, 0, 0, 0.298, 0.158, 0.029);
        for (const s of [-1, 1]) cube(wing, light, s * 0.067, 0, 0.018, 0.111, 0.12, 0.024);
      }
    }
    if (t.group !== 4) {
      cube(tower, wood, 0, y, -0.299, 0.216, 0.164, 0.027);
      cube(tower, light, 0, y, -0.325, 0.155, 0.112, 0.025);
    }
  }
  if (!n) return;
  const cap = group(tower, 0, roof, 0);
  if (t.meal) {
    cube(cap, ivory, 0, 0.064, 0, 0.71, 0.15, 0.701, 0.046);
    for (let k = -3; k <= 3; k++) {
      const c = k % 2 ? '#fc5635' : ivory;
      cube(cap, c, k * 0.1, 0.067, 0.359, 0.102, 0.056, 0.288, 0.019).rotation.x = 0.42;
      ball(cap, c, k * 0.1, 0.001, 0.489, 0.052, 0.063, 0.042, 7);
    }
    if (t.tag === 'cafe') {
      cyl(cap, ivory, 0, 0.249, 0, 0.183, 0.128, 0.193, 20);
      cyl(cap, '#6b3a25', 0, 0.346, 0, 0.146, 0.144, 0.011, 20);
      ring(cap, ivory, 0, 0.34, 0, 0.167, 0.023, 18);
      ring(cap, ivory, 0.179, 0.257, 0, 0.067, 0.021, 14).rotation.x = 0;
    } else {
      for (const [i, c] of ['#f8a839', '#743e25', '#8ca626', '#fdca40'].entries())
        cyl(cap, c, 0, 0.172 + i * 0.04, 0, 0.219, 0.229, 0.042, 16);
      ball(cap, gold, 0, 0.32, 0, 0.221, 0.098, 0.221, 16);
    }
  } else if (t.group === 0) {
    cyl(cap, wood, 0, 0.016, 0, 0.549, 0.549, 0.074, 4).rotation.y = pi / 4;
    cyl(cap, rim, 0, 0.181, 0, 0.098, 0.58, 0.311, 4).rotation.y = pi / 4;
    for (const s of [-1, 1])
      for (const k of [-1, 1])
        rod(cap, '#db6236', [s * 0.41, 0.029, k * 0.41], [s * 0.066, 0.344, k * 0.066], 0.025, 0.017, 8);
    cube(cap, ink, -0.196, 0.26, -0.119, 0.114, 0.262, 0.126, 0.02);
    cube(cap, ivory, -0.196, 0.394, -0.119, 0.151, 0.059, 0.156, 0.013);
  } else if (t.group === 1) {
    cyl(cap, '#e4b572', 0, 0.148, 0, 0.013, 0.461, 0.34, 4).rotation.y = pi / 4;
    ridgeTiles(cap, 0.185, 0.158, 0.771, 0.837, 0.591, rim, '#165843');
    porthole(cap, 0, 0.098, 0.34, 0.076, wood, skylight);
  } else if (t.group === 2) {
    cube(cap, wood, 0, 0.032, 0, 0.764, 0.101, 0.742, 0.023);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        if (i || j) cube(cap, ivory, i * 0.293, 0.127, j * 0.293, 0.157, 0.154, 0.159, 0.025);
  } else if (t.group === 3) {
    cyl(cap, ink, 0, 0.09, 0, 0.317, 0.46, 0.22, 8);
    cyl(cap, rim, 0, 0.202, 0, 0.343, 0.343, 0.069, 8);
    for (let x of [-0.183, 0.183]) {
      cyl(cap, wood, x, 0.295, 0, 0.096, 0.101, 0.16, 8);
      cyl(cap, gold, x, 0.396, 0, 0.12, 0.117, 0.04, 8);
    }
  } else if (t.group === 4) {
    cyl(cap, rim, 0, 0.044, 0, 0.412, 0.412, 0.1, 12);
    cyl(cap, candle, 0, 0.216, 0, 0.176, 0.177, 0.24, 12);
    ring(cap, ink, 0, 0.155, 0, 0.358, 0.022, 21);
    for (let i = 0; i < 8; i++)
      cyl(cap, ink, 0.358 * sin((i * pi) / 4), 0.116, 0.358 * cos((i * pi) / 4), 0.014, 0.018, 0.104, 6);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) cyl(cap, ink, x * 0.136, 0.201, z * 0.136, 0.022, 0.022, 0.216, 6);
    cyl(cap, '#ee452f', 0, 0.393, 0, 0.061, 0.331, 0.17, 8);
  } else {
    cyl(cap, ink, 0, 0.041, 0, 0.398, 0.399, 0.1, 12);
    ball(cap, rim, 0, 0.054, 0, 0.358, 0.319, 0.358, 16);
    ring(cap, gold, 0, 0.139, 0, 0.349, 0.026, 24);
    for (let k = 0; k < 8; k++) {
      const a = k * pi * 0.25;
      pipe(
        cap,
        '#ffc876',
        Array.from({ length: 7 }, (_, j) => {
          const u = (j * pi) / 12;
          return [0.361 * cos(u) * sin(a), 0.055 + 0.319 * sin(u), 0.361 * cos(u) * cos(a)];
        }),
        0.009,
        10,
        5,
      );
    }
    cube(cap, ivory, 0, 0.282, 0.146, 0.089, 0.231, 0.214, 0.044).rotation.x = 0.59;
  }
  cube(tower, color, 0, 0.019, 0, 0.712, 0.068, 0.711, 0.021);
}

// The cut edge, stitched hem and print follow the cloth; the sleeve stays on
// the mast. A single material is shared by every property of the same seat.
const colours = new Map();
function pennantFabric(seat) {
  if (!colours.has(seat)) {
    const map = canvasTexture(288, 160, (ctx, w, h) => {
      ctx.fillStyle = SEATS[seat];
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffdc8f';
      ctx.fillRect(0, 0, 8, h);
      ctx.fillRect(0, 0, w, 6);
      ctx.fillRect(0, h - 6, w, 6);
      ctx.strokeStyle = '#ffe9b3';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 6]);
      for (const y of [13, h - 13]) {
        ctx.beginPath();
        ctx.moveTo(10, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffedb7';
      for (const [x, y, rx, ry, a] of [
        [91, 98, 34, 22, 0],
        [58, 67, 10, 16, -0.49],
        [91, 54, 11, 17, 0],
        [124, 67, 10, 16, 0.49],
      ]) {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, a, 0, 2 * pi);
        ctx.fill();
      }
      ctx.font = '900 81px sans-serif';
      ctx.fillText(String(seat + 1), 149, 111);
    });
    // Read the seat number from both sides.
    const mat = new T.MeshPhongMaterial({ map, side: T.DoubleSide, shininess: 9, specular: 0x141214 });
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        'vec4 printedCloth=texture2D(map, vec2(gl_FrontFacing ? vMapUv.x : 1. - vMapUv.x, vMapUv.y)); diffuseColor *= printedCloth;',
      );
    };
    colours.set(seat, mat);
  }
  return colours.get(seat);
}
function pennant(parent, seat, height, phase) {
  const columns = 16,
    rows = 6,
    uv = [],
    indices = [],
    v = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= columns; i++) {
      const u = i / columns,
        w = j / rows,
        k = j * (columns + 1) + i;
      uv.push(u, w);
      v.push(0.017 + u * (0.667 - 0.127 * (1 - Math.abs(2 * w - 1))), 0.361 * (w - 1), 0);
      if (i && j) indices.push(k - columns - 2, k - columns - 1, k, k - columns - 2, k, k - 1);
    }
  const geo = surface(v, indices, uv);
  const flag = mesh(parent, geo, pennantFabric(seat), 0, height - 0.049, 0.01);
  flag.name = 'park-pennant';
  flag.castShadow = false;
  const pos = geo.getAttribute('position');
  pos.setUsage(T.DynamicDrawUsage);
  geo.getAttribute('normal').setUsage(T.DynamicDrawUsage);
  let last = -1;
  return {
    geo,
    wave(time) {
      if (time >= last && time - last < 0.031) return;
      last = time;
      const t = time * 4.27 + phase;
      for (let i = 0; i <= columns; i++) {
        const u = i / columns,
          drift = t - u * 6.31;
        const ripple = u * (0.077 * sin(drift) + 0.034 * sin(1.23 * t - 4.312 * u));
        const dy = u * (-0.033 + 0.016 * cos(drift));
        for (let j = 0; j <= rows; j++) {
          const k = j * (columns + 1) + i;
          pos.setY(k, v[3 * k + 1] + dy);
          pos.setZ(k, ripple + u * 0.023 * (j / rows - 0.5) * cos(drift));
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}

// The nameplate, posts and sales counter sit on the plot, separately from
// the construction animation and rotating pennant. They never sink through it.
function frontage(base, t, seat, n) {
  const rail = group(base);
  const color = SEATS[seat];
  cube(rail, color, 0, 0.566, 1.115, t.width - 0.17, 0.111, 0.084, 0.037);
  for (let i = 0; i < n; i++) {
    const x = 0.162 * (i - (n - 1) / 2);
    cube(rail, ivory, x, 0.571, 1.161, 0.104, 0.074, 0.029, 0.013);
  }
  const fascia = bake(rail);
  const sign = group(base, 0.161, 0.752, -0.949);
  sign.name = 'tariff-board';
  for (const s of [-1, 1]) {
    const x = s * 0.52;
    cyl(sign, wood, x, 0.183, 0, 0.035, 0.044, 0.365, 9);
    cyl(sign, ink, x, 0.048, 0, 0.066, 0.073, 0.092, 9);
    cyl(sign, gold, x, 0.107, 0, 0.048, 0.048, 0.025, 9);
    rod(sign, wood, [x, 0.11, 0], [x - s * 0.149, 0.265, 0], 0.026, 0.023, 7);
  }
  cube(sign, '#673a27', 0, 0.437, 0, 1.413, 0.431, 0.148, 0.056);
  cube(sign, '#e3a552', 0, 0.439, 0.022, 1.392, 0.411, 0.143, 0.053);
  cube(sign, ink, 0, 0.439, 0.049, 1.338, 0.356, 0.128, 0.042);
  for (const s of [-1, 1]) ball(sign, gold, s * 0.603, 0.44, 0.114, 0.023, 0.023, 0.009, 8);
  const plate = bake(sign);
  const label = plaque(sign, '', 0, 0.444, 0.121, 1.118, 0.298, ivory, 128);
  label.name = 'lease-price';
  return { sign, label, plate, fascia };
}
function makeProperty(tile, t, own) {
  const { player, level: n } = own,
    color = SEATS[player];
  const g = group(tile);
  g.name = 'concession';
  const { sign, label, plate, fascia } = frontage(g, t, player, n);
  const tower = group(g, -t.width * 0.5 + 0.357, 0.754, -0.611);
  tower.name = 'park-tower';
  tower.scale.x = tower.scale.z = 0.932;
  propertyModel(tower, t, n, color);
  const poleHeight = n * 0.316 + 1.134;
  if (!n) {
    cyl(tower, wood, 0, 0.058, 0, 0.169, 0.181, 0.11, 10);
    cyl(tower, gold, 0, 0.119, 0, 0.136, 0.17, 0.028, 10);
    cyl(tower, ink, 0, 0.18, 0, 0.061, 0.105, 0.105, 10);
  }
  cyl(tower, '#754023', 0, poleHeight * 0.5, 0, 0.025, 0.044, poleHeight, 11);
  for (const y of [poleHeight - 0.397, poleHeight - 0.081])
    cyl(tower, gold, 0, y, 0, 0.041, 0.039, 0.028, 11);
  ball(tower, gold, 0, poleHeight, 0, 0.064, 0.079, 0.064, 14);
  const walls = bake(tower);
  const cloth = pennant(tower, player, poleHeight, t.id * 2.454);
  const focus = tower.localToWorld(new T.Vector3(0, 0.32 + 0.158 * n, 0));
  const boardPos = sign.localToWorld(new T.Vector3(0, 0.439, 0));
  return {
    id: t.id,
    g,
    sign,
    tower,
    label,
    focus,
    boardPos,
    cloth,
    level: n,
    player,
    caption: '',
    start: 0,
    scale: 1,
    dispose() {
      g.removeFromParent();
      label.material.map.dispose();
      cloth.geo.dispose();
      for (const part of [label, plate, fascia, walls]) {
        part.geometry.dispose();
        part.material.dispose();
      }
    },
  };
}
export function concessions(spots) {
  const built = new Map();
  function sync(t, s, info, { fresh = false, reduced = false, now = performance.now() } = {}) {
    const own = s.ownership?.[t.id];
    let p = built.get(t.id);
    if (!own) {
      if (p) {
        p.dispose();
        built.delete(t.id);
      }
      return;
    }
    if (p?.player !== own.player || p.level !== own.level) {
      const prev = p?.level;
      p?.dispose();
      p = makeProperty(spots[t.id].p, t, own);
      built.set(t.id, p);
      if (!reduced && !fresh && (prev === undefined || prev < own.level)) {
        p.scale = prev === undefined ? 0.052 : (prev + 1.26) / (own.level + 1.26);
        p.start = now;
        p.tower.scale.y = p.scale;
      }
    } else if (fresh || reduced) {
      p.tower.scale.y = p.scale = 1;
    }
    p.occupied = s.players.some((a) => a.alive && a.pos === t.id);
    const caption = own.mortgaged
      ? '已抵押'
      : s.phase === 'roam'
        ? own.level + ' 级'
        : info.rentLabel?.(t.id) || '已购';
    if (p.caption !== caption) {
      repaintPlaque(p.label, caption, own.mortgaged ? '#ffbc89' : ivory, 128);
      p.caption = caption;
    }
  }
  function frame(visible, mode, focused) {
    for (const p of built.values()) {
      const inspect = mode === 'build' && p.id === focused;
      p.tower.visible = inspect || visible(p.focus, 0.57 + 0.14 * p.level);
      p.sign.visible = inspect || (!p.occupied && visible(p.boardPos, 0.719));
    }
  }
  function tick(now, reduced = false) {
    for (const p of built.values()) {
      if (p.scale !== 1) {
        const u = reduced ? 1 : Math.max(0, Math.min(1, (now - p.start) / 516));
        p.tower.scale.y =
          p.scale + (1 - p.scale) * (smooth(u) + 0.123 * sin(u * pi) ** 2 * sin(2.67 * pi * u));
        if (u === 1) p.tower.scale.y = p.scale = 1;
      }
      if (p.tower.visible) p.cloth.wave(reduced ? 0.72 : now * 0.001);
    }
  }
  return { sync, frame, tick };
}
