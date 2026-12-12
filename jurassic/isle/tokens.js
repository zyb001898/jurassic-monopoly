import { world, vec, pi, smooth, clamp, mix, targets, mark } from './kit.js';
import { friend } from './friends.js';
import { SEATS } from '../park.js';
import { places as route, point, diff } from './route.js';
import { pawn } from '../sculpt.js';

function create(character, index) {
  const color = SEATS[index],
    quality = ['frog', 'dog'].includes(character);
  const model = quality ? friend(+(character === 'dog'), color) : pawn(world, character, color);
  const g = model.g;
  if (!quality) mark(g, 'piece' + index);
  else g.userData.action = 'piece' + index;
  let dir = 0;
  return {
    character,
    g,
    at: -1,
    dest: vec(),
    arc: null,
    scale: 1,
    step: 0,
    crowd: 1,
    jump: 0,
    act(t) {
      model.action = t;
    },
    update(time, angle, cue, dt, reduced) {
      const now = time * 1000;
      let walk = false,
        phase = 0;
      if (this.arc) {
        const { from, start, length } = this.arc;
        phase = clamp((now - start) / length);
        const u = mix(phase, smooth(phase), 0.316);
        g.position.lerpVectors(from, this.dest, u);
        this.jump = Math.sin(Math.PI * phase);
        g.position.y += this.jump * (0.218 + 0.116 * Math.abs(Math.sin(phase * pi * 2)));
        walk = true;
        if (phase >= 1) {
          this.arc = null;
          this.jump = 0;
          walk = false;
        }
      } else {
        this.jump = 0;
        g.position.lerp(this.dest, reduced ? 1 : 1 - Math.exp(-dt * 14));
      }
      const size = mix(g.scale.x, this.scale, reduced ? 1 : 1 - Math.exp(-dt * 13));
      g.scale.setScalar(size);
      dir = mix(dir, walk ? this.step * 0.69 : 0, 1 - Math.exp(-dt * 13));
      const yaw = angle + dir + (index % 2 ? -0.14 : 0.14);
      if (quality) {
        model.face = yaw;
        model.hop = this.jump;
        model.walking = walk;
        model.draw(time, reduced);
      } else {
        g.rotation.y = yaw;
        model.pose(reduced ? 0 : time + index * 0.28, walk, cue);
      }
    },
  };
}
export function tokens(reduced) {
  let pieces = [],
    lastCue = null;
  function sync(state, speed, fresh, now) {
    if (pieces.map((p) => p.character).join('|') !== state.players.map((p) => p.character).join('|')) {
      for (let q of pieces) {
        q.g.removeFromParent();
        const k = targets.indexOf(q.g);
        if (k >= 0) targets.splice(k, 1);
      }
      pieces = state.players.map((p, i) => create(p.character, i));
      fresh = true;
    }
    const moved = [];
    state.players.forEach((p, i) => {
      const q = pieces[i],
        t = route[p.pos],
        same = state.players.filter((a) => a.alive && a.pos === p.pos),
        n = same.length,
        k = same.indexOf(p);
      const isLead = i === state.current,
        order = same.filter((a) => a.id !== state.current).indexOf(p);
      q.g.visible = p.alive;
      if (!p.alive) return;
      let loc;
      if (n === 1) loc = [0, 0];
      else if (n === 2) loc = [k ? 0.643 : -0.643, 0];
      else if (n <= 4) loc = [k % 2 ? 0.553 : -0.553, k < 2 ? 0.475 : -0.475];
      else loc = [((k % 3) - 1) * 0.747, k < 3 ? 0.454 : -0.454];
      if (n > 1 && same.some((a) => a.id === state.current)) {
        if (isLead) loc = [0, -0.455];
        else if (n <= 4) loc = [(order - (n - 2) / 2) * 0.902, 0.499];
        else loc = order < 3 ? [(order - 1) * 0.879, 0.586] : [order === 3 ? -0.942 : 0.942, -0.397];
      }
      const [x, z] = point(p.pos, ...loc);
      q.crowd = n;
      q.scale = n === 1 ? 1.09 : isLead ? (n < 5 ? 0.867 : 0.769) : n === 2 ? 0.76 : n <= 4 ? 0.565 : 0.5;
      q.dest.set(x, t.y + 0.754, z);
      if (fresh || q.at === -1) {
        q.arc = null;
        q.g.position.copy(q.dest);
        q.g.scale.setScalar(q.scale);
      } else if (p.pos !== q.at) {
        moved.push(i);
        const dist = diff(p.pos, q.at);
        q.step = Math.sign(dist);
        if (!reduced && Math.abs(dist) === 1)
          q.arc = { from: q.g.position.clone(), start: now, length: Math.max(128, speed * 0.988) };
        else {
          q.arc = null;
          q.g.position.copy(q.dest);
        }
      }
      q.at = p.pos;
    });
    if (!fresh && state.cue && lastCue !== state.cue.id) pieces[state.cue.player]?.act(now * 0.001);
    lastCue = state.cue?.id;
    return moved;
  }
  return {
    sync,
    get list() {
      return pieces;
    },
    get(i) {
      return pieces[i];
    },
  };
}
