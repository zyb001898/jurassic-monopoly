import test from 'node:test';
import assert from 'node:assert/strict';
import { T, vec, group } from '../jurassic/isle/kit.js';
import { soundBank } from '../jurassic/audio.js';
import {
  laughPose,
  LAUGH_TIME,
  SKILL_TIME,
  KNOCKS,
  TOSS,
  gait,
  performancePose,
  shotTiming,
} from '../jurassic/isle/motion.js';
import { edges } from '../jurassic/isle/landscape.js';
import { adjacent, PLATFORM, strideAt } from '../jurassic/isle/tokens.js';
import { costumed, dieRotations } from '../jurassic/isle/stars.js';
import { family, legs } from '../jurassic/isle/milk.js';
import { signature } from '../jurassic/isle/friends.js';
import { ORDER } from '../jurassic/park.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);
test('双脚交替，支撑脚的世界坐标在落地半程内固定', () => {
  for (const side of [0, 1]) {
    const distance = 1.39;
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      const foot = gait(t - side * 0.5, distance, side, 1);
      assert.ok(foot.lift >= 0 && foot.lift <= 0.175);
      if (i <= 60) {
        near(foot.lift, 0);
        near(foot.z + distance * t, 0.25 * distance);
      } else if (i === 90) near(foot.lift, 0.174);
      const other = gait(t - side * 0.5, distance, 1 - side, 1);
      near(Math.min(foot.lift, other.lift), 0);
      near(foot.arm + other.arm, 0);
    }
  }
});
test('沿海、吊桥和岔口的脚底高度正反一致，奶茶跳起后正好落到下一站', () => {
  let n = 0;
  for (const e of edges)
    for (const [a, b] of [
      [e.a, e.b],
      [e.b, e.a],
    ]) {
      const arc = {
        start: 147,
        length: 550,
        distance: e.span,
        origin: a.id,
        cycles: Math.max(1, Math.round(e.span / 1.572)),
      };
      assert.ok(adjacent(a.id, b.id));
      let maxHop = 0;
      for (let i = 0; i <= 100; i++) {
        const step = strideAt(arc, b.id, 147 + 5.5 * i, 1.056, true);
        const reverse = strideAt({ ...arc, origin: b.id }, a.id, 147 + 5.5 * (100 - i), 1.056);
        assert.ok(Object.values(step).every((v) => typeof v === 'boolean' || Number.isFinite(v)));
        near(step.ground, reverse.ground);
        near(step.progress + reverse.progress, 1);
        if (i === 0 || i === 100) {
          near(step.hop, 0);
          near(step.press, 0);
          near(step.weight, 0);
          near(step.ground, (i ? b : a).y + PLATFORM);
        }
        maxHop = Math.max(maxHop, step.hop);
      }
      assert.ok(maxHop > 0.66);
      n++;
    }
  assert.equal(n, 144);
  assert.equal(adjacent(0, 3), false);
});
test('奶蛙捧腹由连着的前俯、侧晃、仰笑和短暂停顿构成，首尾回到站姿', () => {
  const at = (t) => laughPose(0.226 + t);
  assert.ok(at(0.39).bend > at(0.67).bend && at(1.39).bend > at(1.72).bend);
  assert.ok(at(1.93).lean > 0.22 && at(1.93).hold > 0.94);
  assert.ok(at(2.9).jaw > 0.9 && at(2.9).bend < -0.5);
  assert.ok(at(3.286).squint < 0.15 && at(3.286).jaw < 0.2);
  for (const t of [-1, 0, LAUGH_TIME, LAUGH_TIME + 1]) near(laughPose(t).amp, 0);
  for (let frame = 0; frame < LAUGH_TIME * 120; frame++) {
    const a = laughPose(frame / 120),
      b = laughPose((frame + 1) / 120);
    for (const key of Object.keys(a)) assert.ok(Math.abs(a[key] - b[key]) < 0.116);
  }
});
test('蓝色大肥鱼待机收起碗勺，四次敲击在移动的碗沿准确相遇', () => {
  const root = group(new T.Group()),
    draw = costumed(root, true);
  const bowl = root.getObjectByName('bowl'),
    spoon = root.getObjectByName('spoon');
  for (const t of [-1, 0, 2.08, 3]) {
    draw(performancePose({ time: t, elapsed: t, kind: 'bowl' }));
    assert.equal(bowl.visible, false);
    assert.equal(spoon.visible, false);
  }
  assert.equal(KNOCKS.length, 4);
  for (const t of KNOCKS) {
    for (const phase of [0, 0.26, 0.6, 0.71]) {
      draw(performancePose({ time: t, elapsed: t, kind: 'bowl', phase, weight: 1 }));
      const contact = bowl.localToWorld(vec(-0.236, 0.054, 0.076));
      const tip = spoon.localToWorld(vec(0.251, 0.255, 0.046));
      assert.ok(bowl.visible && spoon.visible);
      near(contact.distanceTo(tip), 0, 1e-5);
    }
  }
});
test('两个独立脸模和六名奶蛙家族成员的技能、走路、笑姿连续播放时关节有效', () => {
  assert.deepEqual(new Set(Object.keys(signature)), new Set(ORDER));
  const heads = [];
  for (const id of ORDER) {
    if (id === 'dog') continue;
    const root = new T.Group();
    const role = ['whale', 'penguin'].includes(id);
    const draw = role ? costumed(root, id === 'whale') : family(id, root, '#d03');
    draw(performancePose({ time: 0 }));
    const bounds = new T.Box3().setFromObject(root, true);
    assert.ok(Math.abs(bounds.min.y) < 0.018 && bounds.max.y < 2.35, id);
    if (role) heads.push(root.getObjectByName(id === 'whale' ? 'blue-porcelain' : 'charcoal-porcelain'));
    for (let i = 0; i <= 120; i++) {
      const t = i / 24;
      const pose = performancePose({
        time: t,
        weight: t < 2 ? 1 : 0,
        phase: t * 2.35,
        elapsed: t,
        kind: role ? signature[id] : 'laugh',
      });
      draw(pose);
      root.updateMatrixWorld(true);
      root.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite), id + ' ' + i));
    }
  }
  assert.notDeepEqual(
    heads[0].geometry.attributes.position.array,
    heads[1].geometry.attributes.position.array,
  );
});

test('过圈技能等角色走完，免单特写保留最后的仰笑和复位', () => {
  for (const kind of ['bowl', 'chirp']) {
    const shot = shotTiming(kind, 580);
    assert.ok(shot.lead > 580);
    assert.equal(shot.duration, SKILL_TIME * 1000);
    assert.ok(shot.total > shot.lead + shot.duration);
    assert.ok(shot.total > shot.lead + KNOCKS.at(-1) * 1000 + 260);
  }
  assert.ok(shotTiming('laugh').total > (LAUGH_TIME + 0.24) * 1000);
  assert.equal(shotTiming('cable', 580), null);
});
test('跳过一段动作只取消对应的音符，关闭声音也取消后续的敲击', (t) => {
  const notes = [];
  const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
  const connect = () => ({ connect() {} });
  class FakeContext {
    state = 'running';
    currentTime = 42;
    createGain() {
      return { gain: param, connect };
    }
    createOscillator() {
      const osc = {
        connect,
        frequency: param,
        disconnected: 0,
        start(at) {
          this.at = at;
        },
        stop(until) {
          this.until = until;
        },
        disconnect() {
          this.disconnected++;
        },
      };
      notes.push(osc);
      return osc;
    }
  }
  const old = globalThis.window;
  t.after(() => {
    if (old === undefined) delete globalThis.window;
    else globalThis.window = old;
  });
  globalThis.window = { AudioContext: FakeContext };
  const bank = soundBank();
  bank.prepare();
  const stop = bank.play('bowl', 0.708);
  bank.play('step');
  for (const [i, v] of KNOCKS.entries()) near(notes[i].at, 42.716 + v);
  notes[0].onended();
  stop();
  stop();
  assert.deepEqual(
    notes.map((n) => n.disconnected),
    [0, 1, 1, 1, 0],
  );
  bank.enable(false);
  assert.equal(notes[4].disconnected, 1);
  bank.play('coin');
  assert.equal(notes.length, 5);
});

test('抛骰、踢腿和走动中，两侧小腿末端始终落在鞋内，尾鳍摆动不擦地', () => {
  const pair = new T.Group(),
    hero = new T.Group();
  const move = legs(pair, { style: 'flipper', width: 0.987, spread: 0.232, height: 0.307 });
  const draw = costumed(hero, true);
  const flukes = hero.getObjectByName('flukes');
  const aabb = new T.Box3();
  const ray = new T.Raycaster();
  for (let f = 0; f <= 192; f++) {
    const t = f / 48,
      phase = t * 2.3;
    const pose = performancePose({ time: t, phase, elapsed: t, kind: 'chirp', weight: t < 2 ? 0 : 1 });
    const kick = (0.84 - 0.16 * Math.cos(8.08 * t)) * pose.act;
    move(pose, { kick, lower: -pose.bounce - 0.057 * kick });
    pair.updateMatrixWorld();
    for (const i of [0, 2]) {
      const ankle = pair.children[i].localToWorld(vec(0, -0.5, 0));
      const foot = pair.children[i + 1];
      const local = foot.worldToLocal(ankle.clone());
      // The narrowest section at ankle height has a radius over .10.
      assert.ok(
        Math.hypot(local.x, local.z) < 0.07 && local.y > 0.055 && local.y < 0.16,
        t + ' ' + local.toArray(),
      );
      ray.set(ankle, vec(0, 1, 0));
      const shoe = foot.children.find((m) => m.isMesh);
      shoe.material.side = T.BackSide;
      assert.ok(ray.intersectObject(shoe, false).length, 'open instep ' + t);
    }
    draw(performancePose({ time: t, phase, elapsed: t, kind: 'bowl', weight: t < 2 ? 0 : 1 }));
    hero.updateMatrixWorld(true);
    assert.ok(aabb.setFromObject(flukes, true).min.y > 0.018, 'tail at ' + t);
  }
});

test('咕咕嘎嘎的骰子沿抛物线飞行，接住时朝外一面为本次奖励点数，任意对面和为七', () => {
  const root = new T.Group(),
    draw = costumed(root, false);
  const die = root.getObjectByName('bonus-die');
  const normals = dieRotations.map((q) => vec(0, 0, 1).applyQuaternion(q));
  const pose = (t, face = 6) => draw(performancePose({ time: t, kind: 'chirp', elapsed: t, face }));
  pose(0);
  assert.equal(die.visible, false);
  for (let face = 1; face <= 6; face++) {
    const normal = normals[face - 1];
    near(normal.dot(normals[6 - face]), -1);
    pose(TOSS.catch + 0.17, face);
    const orientation = die.getWorldQuaternion(new T.Quaternion());
    assert.ok(normal.clone().applyQuaternion(orientation).z > 0.97);
  }
  pose(TOSS.start);
  const release = die.position.clone();
  for (let i = 0; i <= 120; i++) {
    const u = i / 120,
      t = TOSS.start + u * (TOSS.catch - TOSS.start);
    pose(t);
    near(die.position.x, release.x);
    near(die.position.y, release.y + 0.004 * u + 4 * u * (1 - u) * TOSS.rise, 0.00001);
    near(die.position.z, release.z + 0.046 * u);
  }
  pose(SKILL_TIME);
  assert.equal(die.visible, false);
});

test('骰子与翅尖在抬手、出手和接住时贴合，圆角不会陷入翅膀', () => {
  const root = new T.Group(),
    draw = costumed(root, false);
  const die = root.getObjectByName('bonus-die');
  const wing = root.getObjectByName('throwing-wing');
  const inv = new T.Matrix4(),
    transform = new T.Matrix4(),
    point = vec();
  for (let i = 0; i < 249; i++) {
    const t = i / 120;
    draw(performancePose({ time: t, elapsed: t, kind: 'chirp' }));
    if (!die.visible) continue;
    root.updateMatrixWorld();
    inv.copy(die.matrixWorld).invert();
    let gap = Infinity;
    wing.traverse((m) => {
      if (!m.isMesh) return;
      transform.multiplyMatrices(inv, m.matrixWorld);
      const positions = m.geometry.attributes.position;
      for (let j = 0; j < positions.count; j++) {
        point.fromBufferAttribute(positions, j).applyMatrix4(transform);
        // RoundedBoxGeometry side length .319 and corner radius .054.
        const dx = Math.max(0, Math.abs(point.x) - 0.1055),
          dy = Math.max(0, Math.abs(point.y) - 0.1055),
          dz = Math.max(0, Math.abs(point.z) - 0.1055);
        gap = Math.min(gap, die.scale.x * (Math.sqrt(dx * dx + dy * dy + dz * dz) - 0.054));
      }
    });
    assert.ok(Number.isFinite(gap) && gap >= 0, 'overlap at ' + t + ' gap ' + gap);
    if (die.scale.x === 1 && (t <= TOSS.start || t >= TOSS.catch))
      assert.ok(gap < 0.009, 'gap ' + gap + ' at ' + t);
  }
});
