import test from 'node:test';
import assert from 'node:assert/strict';
import { edges, ground, homes, venues, nearestPath } from '../jurassic/isle/landscape.js';
import { stoneArch } from '../jurassic/isle/terrain.js';
import { pathHeight } from '../jurassic/isle/paths.js';
import { places, point, walkPath } from '../jurassic/isle/route.js';
import { resolveQuality } from '../jurassic/isle/quality.js';
import { createRig } from '../jurassic/isle/camera.js';
import { T, world, vec } from '../jurassic/isle/kit.js';

test('内岛与海岸每段路均可双向接驳，角色脚下高程与桥面一致', () => {
  assert.equal(edges.length, 72);
  for (const { a, b, dx, dz, span } of edges) {
    assert.ok(Math.abs(b.y - a.y) / span < 0.38);
    assert.ok(Math.abs(pathHeight(a.id, b.id, 0) - a.y) < 1e-6);
    assert.ok(Math.abs(pathHeight(a.id, b.id, 1) - b.y) < 1e-6);
    for (let i = 0; i <= 64; i++) {
      const s = i / 64,
        h = pathHeight(a.id, b.id, s);
      assert.ok(Math.abs(h - pathHeight(b.id, a.id, 1 - s)) < 1e-6);
      assert.ok(h + 0.67 - ground(a.x + s * dx, a.z + s * dz) > 0.32, a.name + ' → ' + b.name);
    }
  }
  for (const a of places)
    for (const b of places) {
      let id = a.id;
      for (const next of walkPath(id, b.id)) {
        assert.ok(places[id].next.includes(next) || places[next].next.includes(id));
        id = next;
      }
      assert.equal(id, b.id);
    }
});

test('岛内岔口的两条去路同时入镜，公共建筑避开通行带', () => {
  for (const f of venues) assert.ok(nearestPath(f.x, f.z).distance > f.radius + 1.04, places[f.id].name);
  assert.equal(homes.length, 14);
  world.fog = new T.Fog(0xffffff, 1, 50);
  for (const t of places.filter((t) => t.next.length > 1))
    for (const r of [1.6, 1.29, 390 / 844]) {
      const rig = createRig({ dataset: {} }, new Map(), false);
      rig.lens.aspect = r;
      rig.view('junction', t.id);
      rig.frame(0.1, null, false);
      for (const id of [t.id, ...t.next]) {
        const q = places[id],
          u = vec(q.x, q.y + 0.78, q.z).project(rig.lens);
        assert.ok(
          Math.abs(u.x) < 0.92 && Math.abs(u.y) < 0.87 && u.z < 1,
          t.name + ' ' + r + ' ' + q.name + ' ' + u.toArray(),
        );
      }
    }
});

test('绘制质量按设备自动选择，显式精细模式保留阴影与景深', () => {
  assert.equal(resolveQuality('auto', true).shadow, false);
  assert.equal(resolveQuality('auto', false).shadow, true);
  for (const sw of [true, false]) {
    assert.equal(resolveQuality('smooth', sw).finish, false);
    assert.equal(resolveQuality('cinema', sw).finish, true);
    assert.equal(resolveQuality('cinema', sw).samples, 4);
  }
});

test('石拱两侧深入坡面，拱心贯通，岩层不会拦住栈道', () => {
  const geo = stoneArch(),
    v = geo.attributes.position;
  const sides = new Map();
  for (let k = 0; k < geo.index.count; k += 3)
    for (let j = 0; j < 3; j++) {
      const a = geo.index.getX(k + j),
        b = geo.index.getX(k + ((j + 1) % 3));
      if (!sides.delete(b + ',' + a)) sides.set(a + ',' + b, a);
    }
  // Only the two unsealed edges of the continuous arch are underground.
  const bases = [0, 0];
  for (const i of sides.values()) {
    const x = v.getX(i),
      z = v.getZ(i);
    assert.ok(v.getY(i) < ground(x, z));
    bases[Number(x > 6.8)]++;
  }
  assert.ok(bases[0] > 10 && bases[0] === bases[1]);
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i);
    const n = nearestPath(x, z);
    if (y > n.height + 0.51) assert.ok(n.distance > 0.89);
    if (Math.abs(x - 6.8) < 0.55) assert.ok(y - ground(x, z) > 2.4);
    for (const key of ['normal', 'color']) assert.ok(Number.isFinite(geo.attributes[key].getX(i)));
  }
  geo.dispose();
});

test('建筑特写在宽屏、窄窗同时容纳旗尖和正面地名', () => {
  const saved = world.fog;
  world.fog = new T.Fog('#ffffff', 2, 100);
  try {
    const rig = createRig({ dataset: {} }, new Map(), true);
    for (const aspect of [0.45, 0.8, 0.93, 1, 1.25, 1.6, 2.11]) {
      rig.lens.aspect = aspect;
      for (const t of places.filter((t) => t.kind === 'property')) {
        rig.view('build', t.id);
        rig.frame(0.016, {}, false);
        for (const [side, y, depth] of [
          [-t.width / 2 + 0.357, 3.57, 0.611],
          [0, 3.48, 0.611],
          [t.width / 2 - 0.25, 0.1, -1.15],
          [-t.width / 2 + 0.25, 0.1, -1.15],
        ]) {
          const [x, z] = point(t.id, side, depth);
          const ndc = vec(x, t.y + y, z).project(rig.lens);
          assert.ok(
            Math.max(Math.abs(ndc.x), Math.abs(ndc.y)) < 0.93,
            t.name + ' ' + aspect + ' ' + ndc.toArray(),
          );
        }
      }
    }
  } finally {
    world.fog = saved;
  }
});
