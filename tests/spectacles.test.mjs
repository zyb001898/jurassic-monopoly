import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PARK_EVENTS } from '../jurassic/park.js';
import { ground } from '../jurassic/isle/landscape.js';
import { createRig } from '../jurassic/isle/camera.js';
import { T, world, vec, targets } from '../jurassic/isle/kit.js';
import { installFauna } from '../jurassic/isle/fauna.js';
import { sceneOf, views, flockPath, drops, descent } from '../jurassic/isle/spectacles.js';
import { spectacleStage } from '../jurassic/isle/parade.js';
import { atmosphere, tide } from '../jurassic/isle/weather.js';

test('奇景只读取当轮事件，漫游、过期、未指定和结束情况彼此隔离', () => {
  assert.equal(new Set(views.map((e) => e.id)).size, 5);
  assert.equal(sceneOf(null), undefined);
  for (const e of PARK_EVENTS) {
    const s = Object.freeze({
      phase: 'roll',
      round: 5,
      seed: 132,
      parkEvent: Object.freeze({ id: e.id, round: 5 }),
    });
    const selected = views.find((v) => v.id === e.id);
    assert.equal(sceneOf(s), selected);
    if (selected) {
      assert.equal(selected.name, e.name);
      assert.equal(selected.text, e.text);
      assert.ok([0, 1, 2].includes(selected.day));
    }
    assert.equal(sceneOf({ ...s, round: 6 }), undefined);
    assert.equal(sceneOf({ ...s, round: 4 }), undefined);
    assert.equal(sceneOf({ ...s, phase: 'finished' }), undefined);
    assert.equal(sceneOf({ ...s, phase: 'roam' }), undefined);
    assert.equal(sceneOf({ phase: 'roam', scenery: e.id }), selected);
  }
});

test('沿海翼龙按飞行切线朝向，转弯时仍有翼尖间距', () => {
  for (let frame = 0; frame < 3600; frame++) {
    const t = frame / 30;
    const group = Array.from({ length: 7 }, (_, i) => flockPath(t, i));
    for (const [i, bird] of group.entries()) {
      const next = flockPath(t + 0.001, i);
      const dx = next.x - bird.x,
        dz = next.z - bird.z;
      assert.ok((dx * Math.cos(bird.yaw) - dz * Math.sin(bird.yaw)) / Math.hypot(dx, dz) > 0.99999);
      assert.ok(Math.abs(bird.bank) < 0.5);
      assert.ok(bird.y > 11);
      for (const other of group.slice(0, i)) {
        // Maximum half-span in the supplied wing LOD is 3.442 model units.
        const distance = Math.hypot(other.x - bird.x, other.y - bird.y, other.z - bird.z);
        assert.ok(distance > 3.45 * (bird.scale + other.scale));
      }
    }
  }
});
test('空投避开地形，跨周期收放时不瞬移，单个周期内匀速下降', () => {
  for (const i of drops.keys()) {
    let prev = descent(0, i),
      wraps = 0;
    for (let f = 1; f <= 1800; f++) {
      const a = descent(f / 60, i);
      assert.ok(a.size >= 0 && a.size <= 1);
      assert.ok(a.y - ground(a.x, a.z) > 0.34 * a.size);
      if (a.y > prev.y) {
        wraps++;
        assert.ok(a.size < 0.001 && prev.size < 0.001);
      } else assert.ok(Math.abs((prev.y - a.y) * 60 - 16.9 * 0.071) < 1e-8);
      prev = a;
    }
    assert.ok(wraps >= 2);
  }
});
test('观景镜头容纳整队和补给伞，暴雨过后恢复原有色温与雾色', () => {
  const cam = createRig({ dataset: {} }, new Map(), true);
  const lighting = atmosphere();
  cam.view('festival');
  for (const aspect of [1.6, 1.9, 1.29, 390 / 844]) {
    cam.lens.aspect = aspect;
    cam.frame(0.032, null, false);
    for (let f = 0; f < 1020; f++) {
      for (let i = 0; i < 10; i++) {
        const v = i < 7 ? flockPath(f / 30, i) : descent(f / 30, i - 7);
        if (v.size < 0.1) continue;
        const pos = vec(v.x, v.y + (i < 7 ? 0 : 3.36 * v.size), v.z).project(cam.lens);
        assert.ok(
          Math.abs(pos.x) < 1 && Math.abs(pos.y) < 1 && pos.z < 1,
          aspect + ' #' + i + ' ' + pos.toArray(),
        );
      }
    }
  }
  const apply = (rain) => lighting(0, 2, cam.lens, vec(), rain);
  const scene = () => [tide.sky.value.getHex(), tide.deep.value.getHex(), world.fog.color.getHex()];
  assert.equal(apply(0), true);
  const dry = scene();
  assert.equal(apply(1), true);
  assert.notDeepEqual(scene(), dry);
  assert.equal(apply(1), false);
  assert.equal(apply(0), true);
  assert.deepEqual(scene(), dry);
});
test('切景按需构造一次，不占拾取通道，减少动态时所有奇景可静止', async () => {
  installFauna(await readFile(new URL('../jurassic/models/fauna.glb', import.meta.url)));
  const root = new T.Group(),
    count = targets.length;
  const stage = spectacleStage(root);
  const ctx = {
    camera: { position: vec(0, 30, 67) },
    aim: vec(0, 7, 0),
    range: 67,
    heading: 0.18,
    pixels: 800,
    overcast: 1,
    reduced: true,
  };
  const snapshot = () => {
    const data = [];
    root.updateMatrixWorld();
    root.traverseVisible((o) => {
      if (o.isMesh || o.isPoints) {
        data.push(...o.matrixWorld.elements);
        const u = o.material.uniforms;
        if (u) data.push(u.time?.value, u.t?.value);
      }
    });
    return data;
  };
  assert.equal(root.children.length, 0);
  for (let round = 0; round < 2; round++) {
    for (const [i, e] of views.entries()) {
      stage(e, 0, ctx);
      assert.equal(root.children.length, round ? views.length : i + 1);
      assert.deepEqual(
        root.children.filter((c) => c.visible).map((c) => c.name),
        ['park-' + e.id],
      );
      const still = snapshot();
      assert.ok(still.length > 0);
      stage(e, 10, ctx);
      assert.deepEqual(snapshot(), still);
      stage(e, 11, { ...ctx, reduced: false });
      assert.notDeepEqual(snapshot(), still);
      stage(null, 12, ctx);
      assert.deepEqual(snapshot(), []);
    }
  }
  assert.equal(targets.length, count);
});
