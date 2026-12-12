import test from 'node:test';
import assert from 'node:assert/strict';
import { edges, ground, homes, venues, nearestPath } from '../jurassic/isle/landscape.js';
import { pathHeight } from '../jurassic/isle/paths.js';
import { places, walkPath } from '../jurassic/isle/route.js';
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
