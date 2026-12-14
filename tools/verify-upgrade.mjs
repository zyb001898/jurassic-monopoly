// Rehearse replacing the offline file while an actual match is waiting for
// input. Both builds run at exactly the same file: URL in an isolated context.
// node tools/verify-upgrade.mjs [../jurassic-monopoly-play/index.html] [play/index.html]
import assert from 'node:assert/strict';
import { copyFile, mkdtemp, readFile, rmdir, unlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { testBrowser } from './test-browser.mjs';
import { ParkGame } from '../jurassic/game.js';

const source = resolve(process.argv[2] || '../jurassic-monopoly-play/index.html');
const target = resolve(process.argv[3] || 'play/index.html');
const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const browser = await testBrowser({ flat: true });
const folder = await mkdtemp(join(tmpdir(), 'jurassic-upgrade-'));
const file = join(folder, '河谷大富翁.html');
const key = 'rv.jurassic.v1';
try {
  const p = await browser.newPage({ offline: true, viewport: { width: 1280, height: 800 } });
  p.setDefaultTimeout(30000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (req) => {
    if (/^https?:/.test(req.url())) errors.push(req.url());
  });
  // Test storage and rules independently of WebGL availability.
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl') ? null : get.call(this, type, ...args);
    };
  });
  const now = new Date('2026-12-14T01:00:00Z');
  await p.clock.install({ time: now });
  await p.clock.pauseAt(new Date(+now + 1200));
  const act = (name) =>
    p
      .locator('[data-act="' + name + '"]:visible')
      .first()
      .click();
  const save = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  const tick = async (ms = 710) => {
    await p.clock.fastForward(ms);
    assert.deepEqual(errors, []);
  };
  const resume = async () => {
    await p.reload();
    await act('resume');
    for (let i = 0; i < 6 && (await p.locator('#loadingPark').isVisible()); i++) await tick(48);
    assert.ok(await p.locator('#loadingPark').isHidden());
  };
  const until = async (phase) => {
    for (let i = 0; i < 16 && (await save()).phase !== phase; i++) await tick();
    const s = await save();
    assert.equal(s.phase, phase);
    return s;
  };
  await copyFile(source, file);
  await p.goto(pathToFileURL(file).href);
  // Prepare one ordinary saved game. The previous build computes and saves
  // the roll, both route choices and the find at the nest through the UI.
  const g = ParkGame.start({
    characters: ['whale', 'penguin'],
    humans: [true, false],
    rounds: 20,
    seed: 187,
  });
  g.s.handoff = null;
  g.player.pos = 11;
  g.player.forced = 6;
  // Start with only fields understood by the two-tier build. A real old save
  // never had a version marker, even when a player was already at six points.
  delete g.s.affinityVersion;
  delete g.s.excavation;
  for (const player of g.s.players) {
    delete player.flightRentFree;
    player.broker = false;
    player.brokerTurns = 0;
  }
  g.s.players[1].affinity = [6, 5, 0, 3];
  g.s.players[1].title = 0;
  await p.evaluate(
    ([key, s]) => {
      localStorage.setItem(key, JSON.stringify(s));
      localStorage.setItem(
        'rv.jurassic.pref.v1',
        JSON.stringify({ sound: false, marketOpen: false, autoEnd: false, speed: 1 }),
      );
    },
    [key, g.s],
  );
  await resume();
  await act('roll');
  assert.equal((await until('branch')).remaining, 6);
  await act('route:43');
  assert.equal((await until('branch')).remaining, 4);
  await act('route:46');
  const before = await until('encounter');
  assert.equal(before.affinityVersion, undefined);
  assert.deepEqual(before.players[1].affinity, [6, 5, 0, 3]);
  assert.equal(before.players[0].affinity[1], 1);
  assert.equal(before.players[0].relics[1], 1);
  assert.equal(before.remaining, 1);
  await copyFile(target, file);
  await p.reload();
  await act('guide');
  assert.ok((await p.locator('.guideart .kicker').innerText()).includes(version));
  await p.locator('#close').click();
  await resume();
  const migrated = await save();
  assert.equal(migrated.affinityVersion, 2);
  assert.deepEqual(migrated.players[1].affinity, [7, 5, 0, 3]);
  assert.equal(migrated.players[1].title, 0);
  assert.equal(migrated.phase, 'encounter');
  assert.equal(migrated.remaining, 1);
  assert.deepEqual(migrated.players[0].affinity, before.players[0].affinity);
  assert.deepEqual(migrated.players[0].relics, before.players[0].relics);
  assert.deepEqual(migrated, ParkGame.load(structuredClone(before)).s, 'The shipped migration must match the rules');
  await resume();
  assert.deepEqual(await save(), migrated, 'Reloading must neither migrate twice nor skip the encounter');
  await act('encounter:tour');
  const after = await until('end');
  const pilot = after.players[0];
  assert.deepEqual(
    [pilot.pos, pilot.title, pilot.affinity[1], pilot.relics[1], pilot.stocks[1], after.visitors[2]],
    [49, -1, 2, 1, 1, 3],
  );
  await resume();
  assert.deepEqual(await save(), after, 'A reload must not award the stock or affinity twice');
  // Replay the same checkpoint with care. This branch crosses the first
  // threshold, equips the title, and keeps the relic without gifting a share.
  await p.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [key, migrated]);
  await resume();
  await act('encounter:care');
  const cared = await until('end');
  const keeper = cared.players[0];
  assert.deepEqual(
    [keeper.pos, keeper.title, keeper.affinity[1], keeper.relics[1], keeper.stocks[1], cared.visitors[2]],
    [49, 1, 3, 1, 0, 1],
  );
  assert.equal(keeper.tickets, pilot.tickets + 20);
  await resume();
  assert.deepEqual(await save(), cared, 'A reload must preserve the equipped title and grant care rewards only once');
  assert.deepEqual(errors, []);
  console.log(
    'PASS upgrade to ' + version + ', retained tier and movement, distinct care/tour rewards, stable reloads',
  );
} finally {
  await browser.close();
  await unlink(file).catch((e) => {
    if (e.code !== 'ENOENT') throw e;
  });
  await rmdir(folder);
}
