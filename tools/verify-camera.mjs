import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ParkGame } from '../jurassic/game.js';
import { testBrowser } from './test-browser.mjs';

// Two computers, then a human. The first computer passes the fork at tile 5.
const game = ParkGame.start({
  characters: ['frog', 'dog', 'penguin'], humans: [false, false, true], seed: 187,
});
game.s.players.forEach((p, i) => Object.assign(p, { pos: [3, 13, 30][i], forced: [4, 2, 2][i] }));
const browser = await testBrowser();
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1152, height: 720 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const $ = (selector) => page.locator(selector);
  const camera = () => $('#scene').getAttribute('data-camera');
  const focus = () => $('#scene').getAttribute('data-focus');
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('rv.jurassic.v1')));
  async function until(condition, pinned) {
    for (let i = 0; i < 20; i++) {
      const s = await state();
      if (pinned !== undefined && !s.players[s.current].human) {
        assert.equal(await camera(), 'manual', 'computer ' + s.current + ' during ' + s.phase);
        assert.equal(await focus(), pinned);
      }
      if (condition(s)) return;
      // Fire each scheduled action once, independent of GPU speed.
      await page.clock.fastForward(3000);
    }
    assert.fail('Did not reach ' + condition);
  }
  async function drag() {
    const box = await $('#scene canvas').boundingBox();
    const x = box.x + box.width * 0.4, y = box.y + box.height * 0.5;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 120, y + 45, { steps: 4 });
    await page.mouse.up();
    assert.equal(await camera(), 'manual');
    return focus();
  }

  const start = new Date('2026-12-13T06:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(+start + 1000));
  await page.addInitScript((s) => {
    localStorage.setItem('rv.jurassic.v1', JSON.stringify(s));
    localStorage.setItem('rv.jurassic.pref.v1', JSON.stringify({ sound: false, follow: true, autoFast: false }));
  }, game.s);
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'play/index.html')).href);
  await $('[data-act="resume"]').click();
  await until((s) => s.phase === 'moving' && s.players[0].pos === 4);
  assert.equal(await camera(), 'travel');
  assert.equal(await focus(), '4');

  for (const id of [1, 2, 0]) {
    await $('.seat [data-act="focusPlayer:' + id + '"]').click();
    assert.equal(await $('#dialog').isVisible(), false);
    assert.equal(await focus(), String((await state()).players[id].pos));
  }
  assert.equal(await camera(), 'travel');
  await drag();
  await $('.profile [data-act="focusPlayer:0"]').click();
  assert.equal(await camera(), 'travel');
  const pinned = await drag();
  await until((s) => s.phase === 'branch', pinned);
  await $('[data-act="seat:1"]').click();
  assert.ok(await $('#dialog').isVisible());
  assert.match(await $('#modalTitle').innerText(), /资产/);
  await $('#close').click();
  await until((s) => s.current === 1 && s.phase === 'moving', pinned);
  await until((s) => s.current === 2 && s.phase === 'roll', pinned);

  await $('[data-act="roll"]:visible').first().click();
  await until((s) => s.phase === 'moving' && s.players[2].pos === 31);
  assert.equal(await camera(), 'travel');
  assert.equal(await focus(), '31');
  assert.deepEqual(errors, []);
  console.log('PASS avatar focus, assets, manual view across fork and AI turns, early and human follow');
} finally {
  await browser.close();
}
