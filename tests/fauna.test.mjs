import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPECIES } from '../jurassic/species.js';
import { installFauna, creature } from '../jurassic/isle/fauna.js';
import { T } from '../jurassic/isle/kit.js';
import { homes, venues, nearestPath } from '../jurassic/isle/landscape.js';
import { LOOKOUT, lookoutRock, plantFeet } from '../jurassic/isle/wildlife.js';

const data = readFileSync(new URL('../jurassic/models/fauna.glb', import.meta.url));
const manifest = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)));
installFauna(data);

test('图鉴中的 14 个独立物种各有远近两档网格，动作不破坏共享几何', () => {
  assert.deepEqual(
    manifest.scenes.map((s) => s.nodes.length),
    [14, 14],
  );
  for (const { id } of SPECIES) {
    const scene = new T.Scene(),
      a = creature(scene, id),
      b = creature(scene, id);
    const full = a.body.geometry;
    assert.equal(full, b.body.geometry);
    assert.ok(full.index.count >= 40000 * 3);
    const original = full.attributes.position.array.slice();
    a.pose(3, 1, true);
    assert.ok(a.body.geometry.index.count < 3000 * 3);
    assert.notEqual(a.body.geometry, full);
    assert.equal(b.body.geometry, full);
    for (let i = 0; i < 35; i++) {
      a.pose(i * 0.11, Math.sin((i * Math.PI) / 35));
      a.root.updateMatrixWorld();
      assert.ok(a.head.matrixWorld.elements.every(Number.isFinite), id);
    }
    assert.deepEqual(full.attributes.position.array, original);
  }
});

test('肉食恐龙与沧龙的牙根均位于真实颌面内，牙尖朝向口腔', () => {
  let roots = 0;
  for (const id of ['rex', 'carno', 'spino', 'raptor', 'mosa']) {
    const { body } = creature(new T.Scene(), id);
    const rig = manifest.nodes.find((t) => t.name === id).extras;
    assert.equal(rig.gums.length, 2);
    const coords = body.geometry.attributes.position,
      idx = body.geometry.index.array;
    // Even-odd intersections of a vertical ray. Work on the shipped, simplified mesh,
    // not on the sculptor's higher resolution volume.
    const front = [];
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i],
        b = idx[i + 1],
        c = idx[i + 2];
      if (Math.max(coords.getX(a), coords.getX(b), coords.getX(c)) < rig.bite[0]) continue;
      const x = coords.getX(a),
        y = coords.getY(a),
        z = coords.getZ(a),
        dx = coords.getX(b) - x,
        dy = coords.getY(b) - y,
        dz = coords.getZ(b) - z,
        ex = coords.getX(c) - x,
        ey = coords.getY(c) - y,
        ez = coords.getZ(c) - z;
      const det = dx * ez - dz * ex;
      if (Math.abs(det) > 1e-10) front.push({ x, y, z, dx, dy, dz, ex, ey, ez, det });
    }
    function inside(x, y, z) {
      let n = 0;
      for (const f of front) {
        const u = ((x - f.x) * f.ez - (z - f.z) * f.ex) / f.det;
        if (u < 0 || u > 1) continue;
        const v = ((z - f.z) * f.dx - (x - f.x) * f.dz) / f.det;
        if (v >= 0 && u + v <= 1 && y < f.y + u * f.dy + v * f.ey) n++;
      }
      return n % 2 === 1;
    }
    for (const [x, y, z, r, h, depth] of rig.teeth)
      for (const side of [-1, 1]) {
        roots++;
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4;
          assert.ok(
            inside(x + Math.cos(a) * r * 0.82, y - Math.sign(h) * depth, z * side + Math.sin(a) * r * 0.82),
            id + ' exposed tooth root at ' + [x, y, z * side].join(','),
          );
        }
        assert.ok(
          !inside(x - 0.42 * r, y + h, (z - 0.157 * r) * side),
          id + ' enamel collides with jaw at ' + [x, y, z].join(','),
        );
      }
  }
  assert.ok(roots >= 90);
});

import { places } from '../jurassic/isle/route.js';

test('陆栖动物的静息轮廓与道路、站台和建筑基座分离', () => {
  for (const h of homes) {
    if (h.sea || h.air || h.species.id === 'raptor') continue; // the pack has three local transforms
    const pts = creature(new T.Group(), h.species.id).body.geometry.attributes.position;
    const c = Math.cos(h.a) * h.size,
      s = Math.sin(h.a) * h.size;
    const plots = places.filter((q) => Math.hypot(q.x - h.x, q.z - h.z) < 6.5);
    for (let i = 0; i < pts.count; i++) {
      const x = h.x + c * pts.getX(i) + s * pts.getZ(i),
        z = h.z + c * pts.getZ(i) - s * pts.getX(i);
      const distance = nearestPath(x, z).distance;
      assert.ok(distance > 1, h.species.name + ' 与通道重叠');
      for (const q of plots) {
        const dx = x - q.x,
          dz = z - q.z;
        const margin = Math.max(
          Math.abs(dx * Math.cos(q.a) - dz * Math.sin(q.a)) - q.width / 2,
          Math.abs(dx * Math.sin(q.a) + dz * Math.cos(q.a)) - 1.06,
        );
        assert.ok(margin > 0.08, h.species.name + ' 与 ' + q.name + ' 重叠');
      }
      for (const f of venues)
        assert.ok((x - f.x) ** 2 + (z - f.z) ** 2 > f.radius ** 2, h.species.name + ' 与建筑重叠');
    }
  }
});

test('每种陆生动物的双脚都能着地，迅猛龙的趾尖贴合岩台', () => {
  const rock = new T.Mesh(lookoutRock(), new T.MeshBasicMaterial());
  const ray = new T.Raycaster();
  let contacts = 0;
  for (const { id, air, sea, species, size } of homes) {
    if (air || sea) continue;
    const animal = creature(new T.Scene(), species.id);
    const h = plantFeet(size, animal.bounds, id === 13 ? LOOKOUT : 0);
    const v = animal.body.geometry.attributes.position;
    const gap = [10, 10];
    for (let k = 0; k < v.count; k++) {
      if (v.getY(k) > animal.bounds.min.y + 0.021) continue;
      const point = new T.Vector3().fromBufferAttribute(v, k).multiplyScalar(size);
      let surface = 0;
      if (id === 13) {
        ray.set(new T.Vector3(point.x - 0.087, 1, point.z - 0.539), new T.Vector3(0, -1, 0));
        const hit = ray.intersectObject(rock)[0];
        assert.ok(hit);
        surface = hit.point.y;
        contacts++;
      }
      const side = Number(point.z > 0);
      gap[side] = Math.min(gap[side], h + point.y - surface);
    }
    for (const distance of gap)
      assert.ok(distance >= -0.01 && distance < 0.01, species.name + ' ' + distance);
  }
  assert.ok(contacts > 1);
});
