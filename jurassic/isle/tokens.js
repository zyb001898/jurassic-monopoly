import { world, vec, pi, TAU, smooth, clamp, mix, targets, mark, group, ao, sin, cos } from './kit.js';
import { friend, signature } from './friends.js';
import { SEATS } from '../park.js';
import { places, point, diff } from './route.js';
import { pathHeight } from './paths.js';
import { creature } from './fauna.js';
import { TRAILS } from '../expeditions.js';

export const PLATFORM = 0.755;
export function adjacent(a, b) {
  return places[a]?.next.includes(b) || places[b]?.next.includes(a) || false;
}
export function strideAt(arc, end, now, size, jumper = false) {
  const t = clamp((now - arc.start) / arc.length);
  const weight = smooth(t / 0.119) * smooth((1 - t) / 0.115);
  const progress = mix(t, smooth(t), 0.282);
  const stride = arc.distance / (size * arc.cycles);
  const phase = progress * arc.cycles + 0.25;
  const hopPhase = progress * Math.max(1, Math.round(arc.distance / 2.296));
  const flight = hopPhase % 1;
  const hop = jumper ? 0.689 * 4 * flight * (1 - flight) : 0;
  const press = jumper ? Math.pow(cos(hopPhase * pi), 12) * weight : 0;
  const ground = pathHeight(arc.origin, end, progress) + PLATFORM;
  return { progress, ground, weight, phase, stride, hop, press, done: t >= 1 };
}

function create(character, index) {
  const actor = friend(character, SEATS[index]);
  const g = mark(actor.g, 'piece' + index);
  let yaw,
    signal = -10,
    explicit = false,
    face = 6,
    kind,
    glide = 0,
    lookUp = 0;
  const jumper = character === 'naicha' || character === 'naidan';
  return {
    character,
    g,
    actor,
    at: -1,
    dest: vec(),
    arc: null,
    scale: 1,
    crowd: 1,
    jump: 0,
    title: -1,
    flying: false,
    reset() {
      signal = -10;
      kind = null;
      glide = 0;
      lookUp = 0;
      yaw = undefined;
      this.jump = 0;
      this.arc = null;
      this.at = -1;
    },
    act(t, action = signature[character], requested = false, points = 6) {
      face = points;
      explicit = requested;
      kind = action;
      signal = t;
    },
    update(time, angle, dt, reduced, poseForCamera) {
      if (!g.visible) return;
      const size = mix(g.scale.x, this.scale, reduced ? 1 : 1 - Math.exp(-dt * 13));
      g.scale.setScalar(size);
      let moving = null;
      let heading = angle + (index % 2 ? -0.126 : 0.135);
      if (this.arc) {
        const a = this.arc;
        moving = strideAt(a, this.at, time * 1000, size, jumper && !this.flying);
        g.position.lerpVectors(a.from, this.dest, moving.progress);
        g.position.y = moving.ground;
        heading = a.heading;
        if (moving.done) {
          this.arc = null;
          g.position.copy(this.dest);
        }
      } else g.position.lerp(this.dest, reduced ? 1 : 1 - Math.exp(-dt * 14));
      const fly = this.flying ? 0.938 + 0.093 * sin(time * 4.216) : 0;
      glide = mix(glide, fly, reduced ? 1 : 1 - Math.exp(-dt * 8.31));
      this.jump = glide + (moving?.hop || 0);
      yaw ??= heading;
      yaw += diff(heading, yaw, TAU) * (reduced ? 1 : 1 - Math.exp(-dt * (moving ? 16 : 8)));
      const elapsed = reduced && !explicit ? -1 : time - signal;
      lookUp = mix(lookUp, poseForCamera && !moving ? 1 : 0, reduced ? 1 : 1 - Math.exp(-dt * 8.31));
      actor.draw({
        ...moving,
        time,
        index,
        kind,
        face,
        yaw,
        elapsed,
        lookUp,
        still: reduced,
        weight: this.flying ? 0 : moving?.weight || 0,
        hop: this.jump,
      });
      this.heading = yaw;
    },
  };
}

// Only the active explorer brings a young companion to the board. Re-use the
// same sculpt across turns. Keep other players visible on a busy tile.
function followers() {
  const cache = new Map();
  function make(id) {
    const root = group(world);
    const pet = creature(root, id);
    const shadow = ao(root, 0, 0.018, 0, 0.95, 0.658, 0.518);
    const data = { pet, root, shadow };
    cache.set(id, data);
    return data;
  }
  return (lead, time, angle, far) => {
    const flying = lead.flying;
    const id = flying ? 'wing' : TRAILS[lead.title]?.companion;
    for (const o of cache.values()) o.root.visible = false;
    if (!id || (!flying && lead.crowd > 1) || !lead.g.visible) return;
    const { pet, root, shadow } = cache.get(id) || make(id);
    const flyingPet = id === 'wing' || id === 'plesio';
    const s = flying ? 0.421 : id === 'long' ? 0.198 : 0.246;
    root.visible = true;
    root.position.copy(lead.g.position);
    const theta = lead.arc ? lead.heading : angle;
    const along = flying ? 0 : lead.arc ? 0.024 : Math.min(0.981, places[lead.at].width * 0.356);
    const behind = flying ? 0 : lead.arc ? 1.114 : 0.097;
    root.position.x += cos(theta) * along - sin(theta) * behind;
    root.position.z -= sin(theta) * along + cos(theta) * behind;
    root.rotation.y = theta - pi / 2 + (lead.arc ? 0 : -0.606);
    shadow.visible = !flyingPet;
    pet.root.scale.setScalar(s);
    pet.root.position.y = flying
      ? 0.706
      : flyingPet
        ? 0.651 + 0.148 * sin(2.93 * time)
        : lead.arc
          ? 0.096 * Math.abs(sin(time * 12))
          : 0.011;
    pet.pose(time, 0.203 + 0.166 * sin(time * 1.769), far);
  };
}

export function tokens(reduced) {
  const cache = new Map();
  let pieces = [],
    lastCue = null;
  const updatePet = followers();
  function sync(state, speed, fresh, now, leadMs = 0) {
    if (pieces.map((p) => p.character).join('|') !== state.players.map((p) => p.character).join('|')) {
      for (const q of pieces) {
        q.g.removeFromParent();
        const k = targets.indexOf(q.g);
        if (k !== -1) targets.splice(k, 1);
      }
      pieces = state.players.map((p, i) => {
        const key = i + '-' + p.character;
        let q = cache.get(key);
        if (!q) {
          q = create(p.character, i);
          cache.set(key, q);
        } else {
          world.add(q.g);
          targets.push(q.g);
        }
        return q;
      });
      fresh = true;
    }
    const moved = [];
    state.players.forEach((p, i) => {
      const q = pieces[i],
        t = places[p.pos],
        same = state.players.filter((a) => a.alive && a.pos === p.pos),
        n = same.length,
        k = same.indexOf(p),
        isLead = i === state.current,
        order = same.filter((a) => a.id !== state.current).indexOf(p);
      if (fresh) q.reset();
      q.g.visible = p.alive;
      if (!p.alive) return;
      q.title = isLead && state.phase === 'encounter' ? t.trail : p.title ?? -1;
      q.flying = !!p.flying && isLead && ['branch', 'moving'].includes(state.phase);
      let loc;
      if (n === 1) loc = [0, 0];
      else if (n === 2) loc = [k ? 0.643 : -0.643, 0];
      else if (n <= 4) loc = [k % 2 ? 0.553 : -0.553, k < 2 ? 0.475 : -0.475];
      else loc = [((k % 3) - 1) * 0.747, k < 3 ? 0.454 : -0.454];
      if (n > 1 && same.some((a) => a.id === state.current)) {
        if (isLead) loc = [n === 2 ? -0.238 : 0, -0.455];
        else if (n === 2) loc = [0.773, 0.373];
        else if (n <= 4) loc = [(order - (n - 2) / 2) * 0.902, 0.499];
        else loc = order < 3 ? [(order - 1) * 0.879, 0.586] : [order === 3 ? -0.942 : 0.942, -0.397];
      }
      const [x, z] = point(p.pos, ...loc);
      q.crowd = n;
      q.scale =
        n === 1 ? 1.056 : isLead ? (n < 5 ? 0.845 : 0.754) : n === 2 ? 0.74 : n <= 4 ? 0.559 : 0.482;
      const from = q.dest.clone();
      q.dest.set(x, t.y + PLATFORM, z);
      if (fresh || q.at === -1) {
        q.g.position.copy(q.dest);
        q.g.scale.setScalar(q.scale);
      } else if (p.pos !== q.at) {
        moved.push(i);
        if (!reduced && adjacent(q.at, p.pos)) {
          const distance = Math.hypot(x - from.x, z - from.z);
          q.arc = {
            from,
            origin: q.at,
            start: now,
            length: Math.max(112, speed * 0.983),
            distance,
            heading: Math.atan2(x - from.x, z - from.z),
            cycles: Math.max(1, Math.round(distance / 1.572)),
          };
        } else {
          q.arc = null;
          q.g.position.copy(q.dest);
        }
      }
      q.at = p.pos;
    });
    if (
      !fresh &&
      state.cue &&
      lastCue !== state.cue.id &&
      !['cable', 'flight', 'scout'].includes(state.cue.kind)
    ) {
      const p = pieces[state.cue.player];
      if (p && state.cue.kind === 'badge') {
        p.act((now + leadMs) * 0.001, signature[p.character]);
      } else if (
        p &&
        (['guard', 'blade', 'shieldRent'].includes(state.cue.kind)
          ? p.character === 'dog'
          : signature[p.character] === state.cue.kind)
      )
        p.act((now + leadMs) * 0.001, state.cue.kind, false, state.cue.face);
    }
    lastCue = state.cue?.id;
    return moved;
  }
  return {
    sync,
    updatePet,
    get list() {
      return pieces;
    },
    get(i) {
      return pieces[i];
    },
  };
}
