import test from 'node:test';
import assert from 'node:assert/strict';
import { route, heroStops, habitats, wrap, ringPath, point, angleOf, diff } from '../jurassic/isle/route.js';
import { TILES } from '../jurassic/park.js';
import { createRig } from '../jurassic/isle/camera.js';
import { T, world, vec } from '../jurassic/isle/kit.js';

test('全岛路线与原地图一一对应，六个区域各六格', () => {
  assert.equal(route.length, 36);
  assert.equal(heroStops.length, 6);
  assert.equal(Object.keys(habitats).length, 14);
  for (let j = 0; j < 6; j++) {
    assert.equal(route.filter((t) => t.group === j).length, 6);
    assert.equal(route[heroStops[j]].group, j);
    assert.ok(habitats[heroStops[j]]);
  }
  for (const t of route) {
    const u = route[wrap(t.id + 1)];
    for (const k of ['name', 'price', 'baseRent', 'tag', 'kind', 'group']) assert.equal(t[k], TILES[t.id][k]);
    assert.equal(u.id, TILES[t.id].next[0]);
    assert.ok(Math.abs(diff(angleOf(t.x, t.z), t.id)) < 1e-7);
    assert.ok(Math.abs(t.y - u.y) < 0.52);
    assert.ok(Math.abs(diff(t.a, u.a, 2 * Math.PI)) < 0.26);
    const [x, z] = point(t.id, 0, 1.4);
    assert.ok(Math.hypot(x, z) < Math.hypot(t.x, t.z));
  }
});
test('漫游任意起终点只经相邻格，能双向跨过园区入口', () => {
  for (let a = 0; a < 36; a++)
    for (let b = 0; b < 36; b++) {
      const path = ringPath(a, b);
      let from = a;
      assert.ok(path.length <= 18);
      for (const dest of path) {
        assert.equal(Math.abs(diff(dest, from)), 1);
        from = dest;
      }
      assert.equal(from, b);
    }
  assert.deepEqual(ringPath(34, 1), [35, 0, 1]);
  assert.deepEqual(ringPath(0, 35), [35]);
});
test('镜头在正反向连续走完全圈时始终跟住脚下地块', () => {
  world.fog = new T.Fog(0xffffff, 1, 50);
  for (const ratio of [390 / 844, 1.6, 812 / 375])
    for (const sign of [1, -1]) {
      const rig = createRig({ dataset: {} }, new Map(), false);
      rig.lens.aspect = ratio;
      const lead = { g: { position: vec() }, crowd: 1, jump: 0 };
      const foot = (t) => vec(t.x, t.y + 0.76, t.z);
      let yaw = null;
      for (let j = 0; j < 37; j++) {
        const a = route[wrap(j * sign)],
          b = route[wrap((j + 1) * sign)];
        rig.view('travel', b.id, false);
        for (let k = 0; k <= 24; k++) {
          lead.g.position.lerpVectors(foot(a), foot(b), k / 24);
          const s = rig.frame(1 / 60, lead, false);
          let projected = lead.g.position.clone().project(rig.lens);
          assert.ok(Math.abs(projected.x) < 0.52 && Math.abs(projected.y) < 0.65 && projected.z < 1);
          if (yaw !== null) assert.ok(Math.abs(s.heading - yaw) < 0.1, '跨界旋转应连续');
          yaw = s.heading;
        }
      }
    }
});

test('竖屏全岛视角缩到最远时，画面顶部仍能看到完整海面', () => {
  world.fog = new T.Fog(0xffffff, 1, 50);
  for (const ratio of [360 / 800, 390 / 844, 320 / 720, 390 / 720, 480 / 900]) {
    const rig = createRig({ dataset: {} }, new Map(), false);
    rig.lens.aspect = ratio;
    rig.view('wide');
    rig.magnify(0.78);
    rig.frame(0.16, null, false);
    for (const x of [-1, 0, 1]) {
      const ray = new T.Raycaster();
      ray.setFromCamera(new T.Vector2(x, 1), rig.lens);
      const hit = ray.ray.intersectPlane(new T.Plane(vec(0, 1, 0), 0), vec());
      assert.ok(hit && hit.project(rig.lens).z < 1);
    }
  }
});
