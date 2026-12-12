import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPECIES } from '../jurassic/species.js';
import { installFauna, creature } from '../jurassic/isle/fauna.js';
import { T } from '../jurassic/isle/kit.js';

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
