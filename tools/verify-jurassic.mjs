import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { ParkGame } from '../jurassic/game.js';

const url = pathToFileURL(resolve(process.argv[2] || 'play/index.html')).href;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const errors = [],
  network = [];
const screenshots = process.env.QA_ARTIFACTS;
if (screenshots) await mkdir(screenshots, { recursive: true });
async function shot(page, name) {
  if (screenshots) await page.screenshot({ path: resolve(screenshots, name + '.png') });
}
const act = (p, action) =>
  p
    .locator('[data-act="' + action + '"]:visible')
    .first()
    .click();
const getState = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('rv.jurassic.v1')));
async function until(p, phase) {
  await p.waitForFunction(
    (ph) => JSON.parse(localStorage.getItem('rv.jurassic.v1'))?.phase === ph,
    phase,
  );
}
function game(humans = [true, false]) {
  const game = ParkGame.start({ characters: ['frog', 'dog'], humans, rounds: 10, seed: 187 });
  game.s.handoff = null;
  return game;
}
async function restore(p, g) {
  await p.evaluate((s) => localStorage.setItem('rv.jurassic.v1', JSON.stringify(s)), g.s);
  await p.reload();
  await act(p, 'resume');
}
async function boardPage(flat) {
  const c = await browser.newContext({ offline: true, viewport: { width: 1280, height: 800 } });
  if (flat)
    await c.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.includes('webgl') ? null : original.call(this, type, ...args);
      };
    });
  const p = await c.newPage();
  p.on('pageerror', (error) => errors.push(error.message));
  p.on('request', (req) => {
    if (/^https?:/.test(req.url())) network.push(req.url());
  });
  await p.goto(url);
  return p;
}
try {
  const p = await boardPage(true);
  // Freeze the clock between the roll and its first hop, even on a busy test host.
  const epoch = new Date('2026-01-01T12:00:00Z');
  await p.clock.install({ time: epoch });
  await p.clock.pauseAt(new Date(epoch.getTime() + 500));
  const g = game();
  g.player.pos = 6;
  g.player.forced = 1;
  await restore(p, g);
  assert.equal(await p.locator('.flatboard button').count(), 36);
  assert.deepEqual(await p.locator('.event-square strong').allTextContents(), ['?', '!', '?', '!']);
  await p.locator('#rollPrompt button').click();
  await p.clock.runFor(400);
  await p.locator('#rollStage').waitFor();
  assert.match(await p.locator('.roll-card strong').innerText(), /1 点 · 前进 1 格/);
  assert.equal((await getState(p)).players[0].pos, 6);
  await act(p, 'pause');
  const snapshot = await getState(p);
  assert.deepEqual(
    [snapshot.phase, snapshot.moveSteps, snapshot.remaining],
    ['moving', 0, 1],
    'paused before the first hop',
  );
  await p.clock.runFor(3600);
  assert.deepEqual(await getState(p), snapshot);
  await p.reload();
  await act(p, 'resume');
  const resumed = await getState(p);
  assert.deepEqual(
    [resumed.phase, resumed.moveSteps, resumed.remaining],
    ['moving', 0, 1],
    'restored before the first hop',
  );
  await p.locator('#rollStage').waitFor();
  assert.deepEqual((await getState(p)).dice, snapshot.dice);
  await p.clock.runFor(3500);
  await until(p, 'end');
  assert.equal((await getState(p)).players[0].pos, 7);
  await p.locator('#fieldnote [data-act="bankDesk"]').click();
  assert.match(await p.locator('.bank-desk').innerText(), /银行营业中/);
  for (const [operation, n] of [
    ['deposit', 300],
    ['withdraw', 100],
    ['borrow', 600],
    ['repay', 200],
  ]) {
    await p.locator('#bankAmount').fill(String(n));
    await act(p, 'bank:' + operation);
    assert.match(await p.locator('.bank-status').innerText(), new RegExp(String(n)));
  }
  const player = (await getState(p)).players[0];
  await shot(p, 'bank');
  assert.deepEqual([player.money, player.deposit, player.loan], [5000, 200, 400]);
  for (const bad of ['0', '3000', '1.5']) {
    await p.locator('#bankAmount').fill(bad);
    assert.ok(await p.locator('[data-act="bank:borrow"]').isDisabled());
  }
  await p.locator('#close').click();
  await p.locator('#panel [data-act="bankDesk"]').click();
  await p.locator('#close').click();
  await act(p, 'manage');
  assert.equal(await p.locator('.bank-desk').count(), 1);
  g.s.round = 3;
  g.player.pos = 7;
  g.s.phase = 'end';
  await restore(p, g);
  await p.locator('#fieldnote [data-act="bankDesk"]').click();
  assert.match(await p.locator('.bank-desk').innerText(), /第 4 轮恢复营业/);
  assert.ok(await p.locator('[data-act="bank:deposit"]').isDisabled());
  console.log(
    'PASS bank entry, four transactions, cash & limits, closing day, pause/resume dice, flat board signs',
  );

  await p.clock.resume();
  const ai = game([false, true]);
  ai.player.forced = 3;
  ai.s.players[1].blade = 1;
  await restore(p, ai);
  await p.evaluate(() => {
    window.hopTimes = [];
    let pos = 0;
    new MutationObserver(() => {
      const s = JSON.parse(localStorage.getItem('rv.jurassic.v1'));
      if (s.players[0].pos !== pos) {
        pos = s.players[0].pos;
        window.hopTimes.push([pos, performance.now()]);
      }
    }).observe(document.querySelector('#panel'), { childList: true });
  });
  await until(p, 'intercept');
  const times = await p.evaluate(() => window.hopTimes);
  assert.deepEqual(
    times.map((item) => item[0]),
    [1, 2, 3],
  );
  assert.ok(times.slice(1).every((item, i) => item[1] - times[i][1] >= 690));
  assert.ok(await p.locator('#aiFeed').isVisible());
  await act(p, 'feed');
  assert.equal(await p.locator('.feed-body').count(), 0);
  await act(p, 'feed');
  await act(p, 'aiJournal');
  const journal = await p.locator('.ai-journal').innerText();
  assert.match(journal, /买入/);
  assert.match(journal, /第 3 步 · 巡护驿站/);
  assert.match(journal, /未揭晓/);
  assert.doesNotMatch(journal, /翻开「/);
  await p.locator('#close').click();
  await p.waitForTimeout(1450);
  assert.equal((await getState(p)).phase, 'intercept');
  await act(p, 'steal');
  assert.equal((await getState(p)).draw.holder, 1);
  console.log('PASS computer movement cadence, public log, pause for human interception');

  const web = await boardPage(false);
  const scene = game();
  scene.player.pos = 7;
  scene.player.vehicle = 2;
  scene.player.diceCount = 3;
  await restore(web, scene);
  assert.equal(await web.locator('#scene canvas').count(), 1);
  assert.equal(await web.locator('#scene').getAttribute('data-detail'), 'overview');
  await shot(web, 'overview');
  await web.locator('[data-cam="plus"]').click();
  assert.equal(await web.locator('#scene').getAttribute('data-detail'), 'near');
  await shot(web, 'near');
  await web.locator('[data-cam="home"]').click();
  assert.equal(await web.locator('#scene').getAttribute('data-detail'), 'overview');
  await web.locator('#rollPrompt button').click();
  await web.locator('.roll-card').waitFor();
  const rolled = await getState(web);
  assert.equal(rolled.dice.length, 3);
  assert.equal(await web.locator('.die-cube').count(), 3);
  assert.equal(
    await web.locator('.roll-card strong').innerText(),
    rolled.dice.join(' + ') + ' 点 · 前进 ' + rolled.moveTotal + ' 格',
  );
  const map = await web.locator('.mapframe').boundingBox(),
    card = await web.locator('.roll-card').boundingBox();
  assert.ok(
    Math.abs(card.x + card.width / 2 - map.x - map.width / 2) < 2 &&
      Math.abs(card.y + card.height / 2 - map.y - map.height / 2) < 2,
  );
  await shot(web, 'dice');
  for (const [width, height] of [
    [390, 844],
    [812, 375],
  ]) {
    await web.setViewportSize({ width, height });
    await restore(web, scene);
    assert.ok(await web.locator('#rollPrompt').isVisible());
    assert.ok(
      await web.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.documentElement.scrollHeight <= innerHeight + 2,
      ),
    );
    const panel = await web.locator('#panel').boundingBox(),
      map = await web.locator('.mapframe').boundingBox();
    assert.ok(panel.y >= map.y + map.height - 2);
    // Real clicks catch a covered fieldnote or zoom control despite visible markup.
    await web.locator('#fieldnote [data-act="bankDesk"]').click();
    await web.locator('#close').click();
    await web.locator('[data-cam="plus"]').click();
    await shot(web, 'map-' + width);
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(network, []);
  console.log(
    'PASS offline WebGL, map-centered three dice, zoom details, desktop and mobile viewport controls',
  );
} finally {
  await browser.close();
}
