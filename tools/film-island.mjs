// Capture the real game and the real camera from a replayable two-player test position.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { ParkGame } from '../jurassic/game.js';
const replay = ParkGame.start({
  characters: ['frog', 'dog'],
  humans: [true, false],
  rounds: 10,
  seed: 187,
});
replay.s.handoff = null;
replay.s.players[1].pos = 7;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'],
});
const out = resolve(process.env.DEST || 'output');
const frames = resolve(out, 'recording'),
  start = Date.now();
try {
  await mkdir(frames, { recursive: true });
  const page = await browser.newPage({ offline: true, viewport: { width: 1024, height: 700 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 600));
  });
  const epoch = new Date('2026-12-13T00:00:00Z');
  await page.clock.install({ time: epoch });
  await page.clock.pauseAt(new Date(+epoch + 2000));
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'play/index.html')).href);
  await page.evaluate(
    ([s, quality]) => {
      localStorage.setItem('valley.island.quality', quality);
      localStorage.setItem('rv.jurassic.v1', JSON.stringify(s));
      localStorage.setItem(
        'rv.jurassic.pref.v1',
        JSON.stringify({ marketOpen: false, autoEnd: false, sound: false, speed: 0, follow: true }),
      );
    },
    [replay.s, process.env.Q || 'auto'],
  );
  await page.reload();
  await page.locator('[data-act=resume]').click();
  for (let i = 0; i < 4; i++) await page.clock.fastForward(112);
  const roll = await page.locator('#rollPrompt .roll-cta').boundingBox();
  const controls = await page.locator('.maptools').boundingBox();
  assert.ok(roll.x + roll.width <= controls.x, 'The camera controls must not cover the roll button');
  const sequence = new Set();
  for (let frame = 0; frame < 173; frame++) {
    if (frame === 15) {
      await page.locator('#rollPrompt .roll-cta').click();
      await page.mouse.move(1, 1);
    }
    await page.clock.fastForward(40);
    await page.screenshot({
      type: 'jpeg',
      quality: 95,
      path: resolve(frames, String(frame).padStart(4, '0') + '.jpg'),
      timeout: 65000,
    });
    const state = await page.evaluate(() => JSON.parse(localStorage.getItem('rv.jurassic.v1')));
    if (!sequence.has(state.players[0].pos))
      console.log(frame, 'tile', state.players[0].pos, 'dice', state.dice);
    sequence.add(state.players[0].pos);
    if (frame % 25 === 0) console.log(frame, state.phase, Math.round((Date.now() - start) / 1000) + 's');
    assert.deepEqual(errors, []);
  }
  assert.deepEqual([...sequence], [0, 1, 2, 3, 4, 5]);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('rv.jurassic.v1')).phase), 'buy');
} finally {
  await browser.close();
}
execFileSync('ffmpeg', [
  '-loglevel',
  'error',
  '-y',
  '-framerate',
  '25',
  '-i',
  resolve(frames, '%04d.jpg'),
  '-frames:v',
  '173',
  '-c:v',
  'libx264',
  '-pix_fmt',
  'yuv420p',
  '-crf',
  '16',
  '-movflags',
  '+faststart',
  resolve(out, 'island-turn.mp4'),
]);
