// Play the visitor desk at a controlled clock, measure actual WebGL silhouettes
// after draws, and verify selecting a traveller never touches a saved match.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { ORDER, CAST } from '../jurassic/park.js';
import { BADGES } from '../jurassic/badges.js';
import { ParkGame } from '../jurassic/game.js';
import { TOSS } from '../jurassic/isle/motion.js';
const apex = Math.round(500 * (TOSS.start + TOSS.catch));

const source = pathToFileURL(resolve(process.argv[2] || 'play/index.html')).href;
const flat = process.env.FLAT === '1';
const out = process.env.DEST || 'output/fitting' + (flat ? '-flat' : '');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-gpu-compositing'],
});
const page = await browser.newPage({ offline: true, viewport: { width: 1360, height: 850 } });
const errors = [];
page.on('pageerror', (e) => {
  errors.push(e.message);
  console.error(e.message);
});
page.on('request', (r) => {
  if (/^https?:/.test(r.url())) errors.push(r.url());
});
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 120));
});
const $ = (s) => page.locator(s);
const act = (k) =>
  $('#dialog [data-act="' + k + '"]:visible')
    .first()
    .click();
const tick = async (ms = 186) => {
  await page.clock.fastForward(ms);
  assert.deepEqual(errors, []);
};
const snap = async (name) => {
  await page.screenshot({
    path: out + '/' + name + '.jpg',
    animations: 'disabled',
    quality: 94,
    type: 'jpeg',
    timeout: 60000,
  });
  assert.deepEqual(errors, []);
  console.log(name);
};
const margins = async (dt, label) => {
  await page.evaluate(() => {
    window.bounds = null;
    requestAnimationFrame(() => {
      const model = document.querySelector('#friendStudio');
      const canvas = document.createElement('canvas');
      const w = (canvas.width = model.width),
        h = (canvas.height = model.height);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(model, 0, 0);
      const data = ctx.getImageData(0, 0, w, h).data;
      let x0 = w,
        x1 = 0,
        y0 = h,
        y1 = 0;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          if (data[(y * w + x) * 4 + 3] < 208) continue;
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
      window.bounds = [x0, w - x1 - 1, y0, h - y1 - 1, x1 - x0, y1 - y0, w, h];
    });
  });
  await tick(dt);
  const r = await page.evaluate(() => window.bounds);
  assert.ok(r && r[4] > 0 && r[5] > 0, 'Empty actor frame ' + label + ' ' + r);
  if (Math.min(...r.slice(0, 4)) < 3) clips.push([label, r]);
};
const clips = [];
const key = 'rv.jurassic.v1';
const state = () => page.evaluate((key) => localStorage.getItem(key), key);
const initial = JSON.stringify(ParkGame.start({ seed: 7 }).s);
try {
  // Playwright's synthetic clock runs frame callbacks in separate tasks.
  // Retain the viewer backbuffer during readback for this test only.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, opts, ...args) {
      if (type === 'webgl2' && this.id === 'friendStudio')
        return original.call(this, type, { ...opts, preserveDrawingBuffer: true });
      return original.call(this, type, opts, ...args);
    };
  });
  if (flat)
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (k, ...args) {
        return k.startsWith('webgl') ? null : orig.call(this, k, ...args);
      };
    });
  const start = new Date('2026-12-13T12:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(+start + 1500));
  await page.goto(source);
  await snap('welcome');
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [key, initial]);
  await page.reload();
  await snap('return');
  await $('#coverParty [data-act="casting:1"]').click();
  await tick();
  await tick();
  assert.equal(await $('.cast-face').count(), 9);
  assert.equal(await $('.cast-static').isVisible(), flat);
  for (const id of ORDER) {
    await act('tryActor:' + id);
    await tick(108);
    const info = await $('.cast-info').innerText();
    assert.ok(info.includes(CAST[id].skill) && info.includes(BADGES[id].name));
    if (flat) continue;
    await margins(132, id);
    await act('turnFace:back');
    await margins(184, id + ' back');
    await act('turnFace:side');
    await act('pose:walk');
    await margins(656, id + ' stride');
    await act('turnFace:front');
    await act('pose:skill');
    await margins(id === 'frog' ? 1542 : id === 'penguin' ? apex : 1140, id + ' skill');
    await snap(id);
    if (id === 'penguin') {
      await margins(620, 'penguin catch');
      await snap('catch');
    }
    if (id.startsWith('nai')) {
      await act('pose:laugh');
      await margins(1651, id + ' laugh');
    }
  }
  await act('tryActor:whale');
  await tick(144);
  await snap('portrait');
  await act('cancelActor');
  assert.equal(await $('#dialog').isVisible(), false);
  await $('#lobbyActions [data-act="setup"]').last().click();
  await $('#dialog [data-seat="1"]').selectOption('penguin');
  await act('casting:1');
  assert.match(await $('.cast-info').innerText(), /咕咕嘎嘎/);
  await act('tryActor:naicha');
  await act('pickActor');
  assert.equal(await $('#dialog [data-seat="1"]').inputValue(), 'naicha');
  await $('#close').click();
  assert.equal(await state(), initial);
  await $('.lobby-nav [data-act="codex"]').click();
  const canvas = await $('#codexCanvas').elementHandle();
  for (const key of ['wing', 'carno', 'mosa', 'raptor']) {
    await act('codexKind:' + key);
    assert.equal(await canvas.evaluate((node) => node === document.getElementById('codexCanvas')), true);
    assert.equal(await $('#codexCanvas').isVisible(), !flat);
    assert.equal(await $('#specimenPhoto').isVisible(), flat);
    if (!flat) await act('codexPlay');
    await tick(521);
  }
  assert.match(await $('#specimenNotes').innerText(), /迅猛龙/);
  await snap('specimen');
  await $('#close').click();
  for (const [width, height] of [
    [1024, 680],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await $('#lobbyActions [data-act="casting:0"]').click();
    await act('tryActor:penguin');
    await tick(308);
    if (!flat) {
      await act('pose:skill');
      await margins(apex, 'penguin ' + width);
    }
    await snap('fit-' + width);
    const overflow = await $('#modalBody').evaluate((n) => n.scrollWidth - n.clientWidth);
    assert.ok(overflow < 2, 'Overflow ' + overflow);
    await $('#close').click();
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await $('[data-act=canyon]').click();
  for (let i = 0; i < 4; i++) await tick();
  assert.equal(await $('#table').getAttribute('data-phase'), 'roll');
  assert.match(await $('#rollLabel').innerText(), /6/);
  assert.equal(await state(), initial);
  assert.deepEqual(errors, []);
  assert.deepEqual(clips, [], 'Cropped poses ' + JSON.stringify(clips));
  console.log('PASS nine roles, orientations, previews, seat changes, narrow layout, save-safe shortcut');
} catch (e) {
  await page.screenshot({ path: out + '/failure.jpg', quality: 90, type: 'jpeg' });
  console.error(errors);
  throw e;
} finally {
  await browser.close();
}
