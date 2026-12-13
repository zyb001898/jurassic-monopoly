// Verify the complete shipped roll → portrait → resumed turn sequence, including
// the timed audio calls. Pausing the game clock makes the checks independent of GPU speed.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { KNOCKS, CHIRPS, shotTiming } from '../jurassic/isle/motion.js';
import { stepDelay } from '../jurassic/dice.js';

const source = pathToFileURL(resolve(process.argv[2] || 'play/index.html')).href;
const out = process.env.DEST || 'output/performances';
await mkdir(out, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-gpu-compositing'],
});
const p = await b.newPage({ offline: true, viewport: { width: 1280, height: 800 } });
const errors = [];
p.setDefaultTimeout(60000);
p.on('pageerror', (e) => {
  errors.push(e.message);
  console.error(e);
});
p.on('console', (e) => {
  if (e.type() === 'error') errors.push(e.text().slice(0, 200));
});
p.on('request', (r) => {
  if (/^https?:/.test(r.url())) errors.push(r.url());
});
const $ = (s) => p.locator(s);
const act = (k) =>
  $('[data-act="' + k + '"]:visible')
    .first()
    .click();
const phase = () => $('#table').getAttribute('data-phase');
const tick = async (n = 1, ms = 332) => {
  while (n-- > 0) await p.clock.fastForward(ms);
  assert.deepEqual(errors, []);
};
const shot = async (name) => {
  await p.screenshot({ path: out + '/' + name + '.jpg', type: 'jpeg', quality: 96, timeout: 90000 });
  console.log(
    name,
    await phase(),
    await $('#scene').getAttribute('data-camera'),
    await $('#skillShot').innerText(),
  );
  assert.deepEqual(errors, []);
};
const until = async (wanted) => {
  for (let i = 0; i < 12 && (await phase()) !== wanted; i++) await tick(1, 612);
  assert.equal(await phase(), wanted);
};
async function demo(key) {
  await act('demos');
  await act(key);
  await tick(4, 129);
  assert.equal(await $('#scene canvas').count(), 1);
  await until('roll');
  await $('#rollPrompt [data-act=roll]').click();
  await until('moving');
  await $('.roll-card').click();
  await tick(1, 580);
}
async function lobby() {
  await act('pause');
  await act('lobby');
  assert.equal(await p.evaluate(() => localStorage.getItem('rv.jurassic.v1')), null);
}
async function portrait(name) {
  assert.equal(await $('#scene').getAttribute('data-camera'), 'portrait');
  assert.equal(await $('#skillShot').isVisible(), true);
  assert.match(await $('#skillShot').innerText(), name);
}
try {
  const start = new Date('2026-12-13T06:00:00Z');
  await p.addInitScript(() => {
    const start = OscillatorNode.prototype.start,
      scheduled = [];
    window.audioStartTimes = scheduled;
    OscillatorNode.prototype.start = function (time, ...other) {
      scheduled.push(time);
      return start.call(this, time, ...other);
    };
  });
  await p.clock.install({ time: start });
  await p.clock.pauseAt(new Date(+start + 1000));
  await p.goto(source);
  await demo('rice');
  await portrait(/敲盆/);
  const times = await p.evaluate(() => window.audioStartTimes.slice(-4));
  assert.equal(times.length, 4);
  for (let i = 0; i < 4; i++) assert.ok(Math.abs(times[i] - times[0] - (KNOCKS[i] - KNOCKS[0])) < 0.003);
  await tick(3, 250);
  await tick(1, 413);
  await shot('bowl-impact');
  await tick(1, 520);
  await shot('bowl-lift');
  assert.equal(await phase(), 'rice');
  await tick(1, 1410);
  assert.equal(await $('#skillShot').isHidden(), true);
  await until('end');
  await lobby();
  await demo('bonus');
  await portrait(/过圈奖励骰/);
  const chirps = await p.evaluate(() => window.audioStartTimes.slice(-4));
  for (let i = 0; i < 4; i++) assert.ok(Math.abs(chirps[i] - chirps[0] - CHIRPS[i] + CHIRPS[0]) < 0.003);
  const { lead } = shotTiming('chirp', stepDelay(true, 0));
  await tick(3, Math.floor(lead / 3));
  await tick(1, Math.round((lead % 3) + CHIRPS[2] * 1000));
  await shot('chirp');
  await tick(2, 309);
  await shot('die-caught');
  await act('skipSkill');
  assert.equal(await $('#skillShot').isHidden(), true);
  await until('end');
  await lobby();
  await demo('meal');
  await until('rent');
  await act('laugh');
  await portrait(/捧腹大笑/);
  await tick(2, 344);
  await shot('receipt');
  await tick(4, 299);
  await shot('laugh-bow');
  await tick(4, 298);
  await shot('laugh-rise');
  await tick(1, 786);
  assert.equal(await phase(), 'end');
  assert.equal(await $('#skillShot').isVisible(), true);
  await tick(1, 660);
  assert.equal(await $('#skillShot').isHidden(), true);
  await lobby();
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await demo('bonus');
  assert.equal(await $('#skillShot').isVisible(), false);
  await until('end');
  await lobby();
  assert.deepEqual(errors, []);
  console.log(
    'PASS two lap skills, four timed bowl contacts, laughing before turn advance, skip and reduced motion',
  );
} catch (e) {
  await p.screenshot({ path: out + '/failure.jpg' });
  throw e;
} finally {
  await b.close();
}
