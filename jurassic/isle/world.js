import { T, world, vec, sin, clamp, targets, motions } from './kit.js';
import { places as route, sectorNames, heroStops } from './route.js';
import { terrain } from './terrain.js';
import { wildlife } from './wildlife.js';
import { tiles } from './tiles.js';
import { sites } from './sites.js';
import { atmosphere } from './weather.js';
import { spectacleStage } from './parade.js';
import { sceneOf } from './spectacles.js';
import { finish } from './finish.js';
import { createRig } from './camera.js';
import { tokens } from './tokens.js';
import { selectedQuality, rememberQuality, softwareGL, resolveQuality } from './quality.js';
let park;
export function buildWorld() {
  const lighting = atmosphere();
  const { canopy, islands } = terrain();
  const buildings = sites(),
    animals = wildlife(),
    plots = tiles();
  return { lighting, animals, plots, buildings, canopy, islands, shows: spectacleStage(world) };
}
export function frameScenery(
  { buildings, canopy, islands, animals, plots },
  rig,
  t,
  aim,
  range,
  smoothMode = false,
) {
  const camera = rig.lens;
  // Cut away only foreground scenery between the camera and a close-up subject.
  const cutaway = ['travel', 'portrait', 'player', 'manual', 'tile', 'build', 'animal', 'junction'].includes(rig.mode);
  const view = vec().subVectors(camera.position, aim).normalize();
  const tmp = vec();
  function visible(point, radius) {
    if (!cutaway) return true;
    tmp.subVectors(point, aim);
    const depth = tmp.dot(view);
    if (depth < 1.19 || depth > range + radius * 1.36) return true;
    return (
      tmp.addScaledVector(view, -depth).length() > radius + Math.max(0, (range - depth) / range) * 0.51
    );
  }
  for (const a of animals.values()) {
    const wanted = rig.mode === 'animal' && a.id === rig.focus;
    a.root.visible =
      wanted ||
      (visible(a.focus, a.id === 12 ? 2.651 : 2.05) &&
        (rig.mode !== 'animal' || a.focus.distanceTo(aim) > 7.64));
    a.update(t, camera, wanted, smoothMode);
  }
  for (const f of buildings)
    f.root.visible =
      visible(f.focus, f.radius + (rig.mode === 'animal' ? 1.235 : 0)) &&
      (rig.mode !== 'animal' || f.focus.distanceTo(aim) > 4.73);
  for (const tree of canopy) tree.root.visible = visible(tree.focus, tree.radius + 0.89);
  plots.frame(visible, rig.mode, rig.focus);
  islands.visible = range < 40;
  for (const f of motions) f(t);
}

export function createIsland(host, onSelect, hooks) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {
    powerPreference: 'high-performance',
    antialias: false,
    alpha: false,
  });
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: false, antialias: false });
  const software = softwareGL(gl);
  let config = resolveQuality(selectedQuality(), software);
  renderer.shadowMap.enabled = config.shadow;
  host.dataset.quality = config.value;
  renderer.info.autoReset = false;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { animals, plots, lighting, shows } = (park ??= buildWorld()),
    pieces = tokens(reduced),
    rig = createRig(host, animals, reduced),
    camera = rig.lens;
  let fx = config.finish ? finish(renderer, camera, world, config.samples) : null;
  host.append(canvas);
  let state = null,
    tour = null,
    prevTime = 0,
    paused = false,
    frame = 0,
    disposed = false,
    releaseAt = 0,
    viewedSeat = null,
    clock = 0,
    dirty = true;
  let height = 1,
    width = 1,
    quality = config.ratio,
    sluggish = 0,
    day = 0,
    sun = 0,
    manualLight = false,
    overcast = 0,
    labels = true,
    shadowAt = 0,
    prevHeading = 0;
  let lastRange = 20;
  const badge = document.createElement('div');
  badge.className = 'isle-badges';
  host.append(badge);
  const anchors = heroStops.map((id, i) => {
    const el = document.createElement('button');
    el.className = 'isle-badge';
    el.style.setProperty('--zone', route[id].tint);
    el.innerHTML = '<span>0' + (i + 1) + '</span>' + sectorNames[i];
    el.onclick = () => {
      if (tour) tour.zone(i);
      else pick(id);
    };
    badge.append(el);
    return { el, id };
  });
  const signposts = document.createElement('div');
  signposts.className = 'wayfinding';
  signposts.hidden = true;
  host.append(signposts);
  const signs = [0, 1].map((i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'way-sign';
    b.onclick = () => {
      if (rig.mode !== 'junction' || paused) return;
      if (tour) tour.takePath(i);
      else if (state.phase === 'branch' && !state.handoff) hooks.info.takePath?.(+b.dataset.way);
    };
    signposts.append(b);
    return b;
  });
  function signLocations(lead) {
    const origin = route[lead.at];
    signposts.hidden =
      rig.mode !== 'junction' ||
      origin?.next.length !== 2 ||
      (!tour && (state.phase !== 'branch' || state.handoff));
    if (signposts.hidden) return;
    const [a, b] = origin.next.map((id) => project(id));
    const clash = Math.abs(a.x - b.x) < 132 && Math.abs(a.y - b.y) < 62;
    const names = origin.stop === 'fork' ? ['营地线', '寻宝线'] : ['环岛', '进岛'];
    signs.forEach((el, i) => {
      const id = origin.next[i],
        v = i ? b : a;
      if (+el.dataset.way !== id) {
        el.dataset.way = id;
        const name = document.createElement('strong');
        name.textContent = names[i];
        el.replaceChildren(name, document.createTextNode(route[id].name));
      }
      el.disabled = !tour && (!state.players[state.current].human || hooks.info.canChoose?.() === false);
      const y = Math.round(v.y - 32 - (clash && i ? 50 : 0));
      const margin = width <= 800 ? 60 : 78;
      const x = Math.round(clamp(v.x, margin, width - margin));
      el.hidden = v.z > 1 || v.z < -1 || v.x < 0 || v.x > width || y < 63 || y > height - 79;
      if (!el.hidden) {
        el.style.transform = 'translate(-50%,-100%) translate(' + x + 'px,' + y + 'px)';
        el.style.setProperty('--tip-offset', Math.round(clamp(v.x - x, -31, 31)) + 'px');
      }
    });
  }
  const hint = document.createElement('div');
  hint.className = 'isle-tip';
  hint.hidden = true;
  host.append(hint);
  // Resizing a WebGL canvas clears it. Resize only in the frame that redraws it,
  // never in a ResizeObserver after the frame has already been painted.
  function fit(w, h) {
    const ratio = Math.min(quality, devicePixelRatio || 1, Math.sqrt(config.pixels / (w * h)));
    if (w === width && h === height && ratio === renderer.getPixelRatio()) return;
    width = w;
    height = h;
    camera.aspect = width / height;
    renderer.setDrawingBufferSize(width, height, ratio);
    fx?.size();
    dirty = true;
    shadowAt = 0;
  }
  function setQuality(value) {
    rememberQuality(value);
    config = resolveQuality(value, software);
    renderer.shadowMap.enabled = config.shadow;
    host.dataset.quality = config.value;
    quality = config.ratio;
    fx?.dispose();
    fx = config.finish ? finish(renderer, camera, world, config.samples) : null;
    fx?.size();
    dirty = true;
  }
  function draw() {
    renderer.info.reset();
    if (fx) fx.draw(lastRange, clamp(sun - 1));
    else renderer.render(world, camera);
    host.dataset.triangles = String(renderer.info.render.triangles);
    host.dataset.calls = String(renderer.info.render.calls);
  }
  function active() {
    return pieces.get(state?.current) || pieces.get(0);
  }
  function select(id, center = true) {
    plots.selected.visible = Number.isInteger(id);
    if (!plots.selected.visible) return;
    const t = route[id];
    plots.selected.position.set(t.x, t.y, t.z);
    plots.selected.rotation.y = t.a;
    plots.selected.scale.x = t.width / 2.6;
    if (center && state && rig.mode !== 'travel') {
      focus('tile', id);
      if (animals.has(id)) animals.get(id).react();
    }
  }
  function sync(s, ms = 430, leadMs = 0) {
    const fresh = state !== s,
      newSession = fresh && (s.phase !== 'roam' || state?.phase !== 'roam'),
      now = performance.now();
    state = s;
    if (
      rig.mode === 'festival' &&
      s.phase !== 'roam' &&
      (s.handoff || !s.players[s.current].human || !['roll', 'end'].includes(s.phase) || !sceneOf(s))
    ) {
      focus('wide');
    }
    const moved = pieces.sync(s, ms, fresh, now, leadMs);
    // A one-off avatar inspection must not follow that seat on its next turn
    // when automatic following is disabled or the viewer is looking around.
    if (moved.includes(viewedSeat)) {
      rig.hold();
      viewedSeat = null;
    }
    if (fresh) {
      if (newSession) {
        // Do not carry a storm or a manually selected hour into the next visit.
        const show = sceneOf(s);
        day = 0;
        sun = show?.day ?? day;
        overcast = show?.id === 'storm' ? 1 : 0;
        manualLight = false;
      }
      shadowAt = 0;
      releaseAt = 0;
      prevHeading = 0;
    }
    if (moved.includes(s.current)) {
      host.dataset.landing = String(s.players[s.current].pos);
      const id = active().at;
      if (rig.mode === 'travel') rig.view('travel', id, false);
      if (animals.has(id)) animals.get(id).react();
      if (!tour && s.phase !== 'moving' && rig.mode === 'travel') releaseAt = now + 2160;
    }
    plots.sync(s, hooks.info, { fresh, now, reduced });
    dirty = true;
  }
  function project(id, player) {
    const q = Number.isInteger(player) && pieces.get(player),
      t = route[id];
    if (!q && !t) return null;
    const v = q
      ? q.g.position.clone().add(vec(0, (q.actor.height + 0.181 + q.jump) * q.g.scale.x, 0))
      : vec(t.x, t.y + 0.842, t.z);
    v.project(camera);
    return { x: ((v.x + 1) * width) / 2, y: ((1 - v.y) * height) / 2, z: v.z };
  }
  function focus(mode, id = 0) {
    releaseAt = 0;
    viewedSeat = null;
    rig.view(mode, id);
    dirty = true;
    hint.hidden = true;
  }
  function track(id) {
    if (!Number.isInteger(id)) return;
    releaseAt = 0;
    viewedSeat = null;
    rig.view('travel', id, rig.mode !== 'travel');
    dirty = true;
  }
  function release(ms) {
    if (rig.mode !== 'travel') return;
    if (!ms) {
      focus('wide');
      return;
    }
    if (!releaseAt) releaseAt = performance.now() + Math.max(ms, 2020);
  }
  function manualCamera() {
    releaseAt = 0;
    if (!tour && hooks.info.manualCamera?.()) {
      rig.hold();
      viewedSeat = null;
    }
  }
  function zoom(k) {
    manualCamera();
    rig.magnify(k);
    dirty = true;
  }
  function light(i) {
    day = i;
    manualLight = !!state && state.phase !== 'roam';
    host.dataset.light = String(i);
    dirty = true;
  }
  function tick(now) {
    if (paused || disposed || gl.isContextLost()) return;
    frame = requestAnimationFrame(tick);
    if (!state || document.hidden) return;
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const gap = prevTime ? now - prevTime : 16.6;
    if (!dirty && gap < (reduced ? 78 : 16)) return;
    const dt = clamp(gap / 1000, 0.001, 0.32);
    prevTime = now;
    clock = now / 1000;
    if (gap > 82 && gap < 335) sluggish++;
    else sluggish = Math.max(0, sluggish - 1);
    if (
      config.value === 'auto' &&
      sluggish > 11 &&
      quality > 0.79 &&
      width * height * renderer.getPixelRatio() ** 2 > 625000
    ) {
      quality = Math.max(0.78, renderer.getPixelRatio() * 0.81);
      sluggish = 0;
    }
    fit(w, h);
    tour?.step(now);
    if (releaseAt && now >= releaseAt) {
      focus('tile', active().at);
    }
    const lead = active();
    if (!lead) return;
    const rolling = tour ? tour.dice : !document.getElementById('rollStage').hidden;
    const t = reduced ? 0.517 : clock;
    for (const q of pieces.list)
      q.update(clock, route[q.at]?.a ?? prevHeading, dt, reduced, q === lead && rig.mode === 'portrait');
    const subject = pieces.get(viewedSeat) ?? lead;
    const { range, heading, aim, wide } = rig.frame(dt, subject, rolling && !tour);
    prevHeading = heading;
    pieces.updatePet(lead, t, heading, range > 18);
    lastRange = range;
    host.dataset.tile = String(lead.at);
    const show = sceneOf(state);
    const target = show && !manualLight && state.phase !== 'roam' ? show.day : day;
    const rain = show?.id === 'storm' ? 1 : 0;
    host.dataset.light = String(target);
    host.dataset.spectacle = show?.id || '';
    sun = reduced ? target : sun + clamp(target - sun, -dt * 2, dt * 2);
    overcast = reduced ? rain : overcast + clamp(rain - overcast, -dt * 1.35, dt * 1.35);
    const change = lighting(sun, t, camera, aim, overcast);
    frameScenery(park, rig, t, aim, range, config.value === 'smooth');
    shows(show, t, { camera, aim, range, heading, reduced, pixels: canvas.height, overcast });
    const leadVisible = lead.g.visible && state.phase !== 'finished';
    plots.arrow.visible = leadVisible && (wide || rig.mode === 'zone');
    plots.arrow.position.copy(lead.g.position);
    plots.arrow.position.y += lead.g.scale.y * 2.515 + 0.14 * sin(t * 4);
    plots.arrow.scale.setScalar(wide ? 2.16 : 1.08);
    plots.arrow.rotation.y = t * 1.508;
    plots.tick(now, reduced);
    signLocations(lead);
    if (change || now >= shadowAt || dirty) {
      renderer.shadowMap.needsUpdate = true;
      shadowAt = now + (wide ? 495 : 171);
    }
    badge.hidden = !!tour || !labels || !wide || host.dataset.detail === 'near' || rolling;
    if (!badge.hidden) {
      const positions = [];
      for (const { el, id } of anchors) {
        const v = project(id);
        const w = width < 600 ? 70 : 108,
          h = height < 480 ? 16 : 29;
        const skip =
          v.z > 1 ||
          v.x < w * 0.49 ||
          v.x > width - w * 0.49 ||
          v.y < (tour ? 54 : 53) ||
          v.y > height - (tour && width < 700 ? 136 : 64) ||
          positions.some(([x, y]) => Math.abs(x - v.x) < w && Math.abs(y - v.y) < h);
        el.hidden = skip;
        if (!skip) {
          el.style.transform =
            'translate(-50%,-50%) translate(' + Math.round(v.x) + 'px,' + Math.round(v.y) + 'px)';
          positions.push([v.x, v.y]);
        }
      }
    }
    if (!tour) {
      const bubble = document.getElementById('stepBubble');
      if (bubble && !bubble.hidden) {
        const p = project(null, state.current);
        bubble.style.left = p.x + 'px';
        bubble.style.top = p.y - 14 + 'px';
      }
    }
    draw();
    dirty = false;
    host.dataset.ready = 'yes';
  }
  function pause(value) {
    paused = value;
    cancelAnimationFrame(frame);
    prevTime = 0;
    if (!value) {
      frame = requestAnimationFrame(tick);
    }
  }
  function pick(id) {
    hint.hidden = true;
    if (!Number.isInteger(id)) return;
    if (tour) tour.choose(id);
    else onSelect(id);
  }
  const cursor = new T.Vector2(),
    ray = new T.Raycaster();
  function hit(e) {
    const rect = canvas.getBoundingClientRect();
    cursor.set(((e.clientX - rect.left) / width) * 2 - 1, 1 - ((e.clientY - rect.top) / height) * 2);
    ray.setFromCamera(cursor, camera);
    const top = ray
      .intersectObjects(
        targets.filter((g) => g.visible),
        true,
      )
      .find(({ object }) => {
        if (!object.isMesh || object.material.depthWrite === false) return false;
        for (let node = object; node; node = node.parent) if (!node.visible) return false;
        return true;
      });
    if (!top) return;
    let o = top.object;
    while (o && !o.userData.action) o = o.parent;
    const a = o?.userData.action || '';
    if (a === 'dino') return 1;
    if (a === 'cable') return top.point.x > 0 ? 9 : 27;
    if (a.startsWith('piece')) return pieces.get(+a.slice(5))?.at;
    if (a.startsWith('animal')) return +a.slice(6);
    if (a.startsWith('tile')) return +a.slice(4);
  }
  const pointers = new Map();
  let prevX,
    prevY,
    dragged = false,
    lastSpan = 0,
    hoverTime = 0;
  const span = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    prevX = e.clientX;
    prevY = e.clientY;
    pointers.set(e.pointerId, { x: prevX, y: prevY });
    dragged = pointers.size > 1;
    hint.hidden = true;
    if (dragged) lastSpan = span();
  };
  canvas.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) {
      if (e.pointerType === 'mouse' && e.timeStamp > hoverTime) {
        hoverTime = e.timeStamp + 110;
        const id = hit(e);
        canvas.style.cursor = Number.isInteger(id) ? 'pointer' : 'grab';
        hint.hidden = !Number.isInteger(id) || !!tour;
        if (!hint.hidden) {
          hint.innerHTML = hooks.info.tip(id);
          hint.style.left = clamp(e.offsetX + 12, 7, width - 211) + 'px';
          hint.style.top = clamp(e.offsetY + 17, 44, height - 78) + 'px';
        }
      }
      return;
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size > 1) {
      const next = span();
      if (lastSpan > 0) zoom(next / lastSpan);
      lastSpan = next;
      return;
    }
    let dx = e.clientX - prevX,
      dy = e.clientY - prevY;
    if (!dragged && Math.hypot(dx, dy) < 5) return;
    if (!dragged) manualCamera();
    dragged = true;
    rig.move(dx, dy);
    dirty = true;
    prevX = e.clientX;
    prevY = e.clientY;
  };
  canvas.onpointerup = (e) => {
    pointers.delete(e.pointerId);
    if (!dragged) pick(hit(e));
    const a = [...pointers.values()][0];
    if (a) {
      prevX = a.x;
      prevY = a.y;
    }
  };
  canvas.onpointercancel = (e) => {
    pointers.delete(e.pointerId);
    dragged = true;
  };
  canvas.onpointerleave = () => (hint.hidden = true);
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.041 : 0.00118)));
    },
    { passive: false },
  );
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    hooks.lost();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    hooks.restored();
    if (!paused) pause(false);
  });
  focus('wide');
  light(0);
  return {
    sync,
    select,
    track,
    release,
    project,
    zoom,
    pause,
    home: () => focus('wide'),
    intro: () => rig.snap(),
    lost: () => gl.isContextLost(),
    labels() {
      labels = !labels;
      for (const s of plots.spots) s.label.visible = labels;
      return labels;
    },
    dispose() {
      disposed = true;
      pause(true);
      fx?.dispose();
      renderer.dispose();
      canvas.remove();
      badge.remove();
      signposts.remove();
      hint.remove();
    },
    control(op, value) {
      if (op === 'tour') {
        tour = value;
        labels = true;
        for (const s of plots.spots) s.label.visible = true;
        hint.hidden = true;
        rig.snap();
        focus('wide');
        return true;
      }
      if (op === 'view') {
        focus(value.mode, value.id);
        if (value.mode === 'animal') animals.get(value.id)?.react();
      }
      if (op === 'player') {
        const piece = pieces.get(value);
        if (piece?.g.visible) {
          focus('player', piece.at);
          viewedSeat = value;
        }
      }
      if (op === 'skill') {
        focus('portrait', active().at);
        active().act(performance.now() * 0.001 + 0.38, value, true);
      }
      if (op === 'skipSkill') active().act(-10);
      if (op === 'endSkill' && rig.mode === 'portrait') focus('tile', active().at);
      if (op === 'day') light(value);
      if (op === 'quality') setQuality(value);
      if (op === 'save') {
        const place = rig.mode === 'festival' ? sceneOf(state)?.name : route[rig.focus].name;
        draw();
        canvas.toBlob((b) => {
          if (!b) return;
          const a = document.createElement('a');
          a.download = '河谷大富翁-' + (place || '全岛') + '.png';
          a.href = URL.createObjectURL(b);
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 30000);
        });
      }
      return true;
    },
  };
}
