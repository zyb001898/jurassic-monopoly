// Offline walkthrough and repeatable review images. Run after npm run build.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'],
});
try {
  const p = await b.newPage({ offline: true, hasTouch: true, viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 500));
  });
  const epoch = new Date('2026-12-13T00:00:00Z');
  await p.clock.install({ time: epoch });
  await p.clock.pauseAt(new Date(+epoch + 2000));
  await p.goto(pathToFileURL(resolve(process.argv[2] || 'play/index.html')).href);
  const folder = process.env.DEST || 'output/island';
  await mkdir(folder, { recursive: true });
  const tick = async (n = 4, dt = 320) => {
    while (n-- > 0) await p.clock.fastForward(dt);
  };
  const get = (selector, key) =>
    p
      .locator(selector)
      .first()
      .getAttribute('data-' + key);
  const shot = async (name) => {
    await p.screenshot({
      path: resolve(folder, name + '.jpg'),
      type: 'jpeg',
      quality: 96,
      timeout: 120000,
    });
    assert.deepEqual(errors, []);
    console.log(name, await get('#scene', 'camera'));
  };
  const tap = async (selector) => {
    await p.locator(selector).first().tap({ timeout: 35000 });
    await tick();
  };
  await tap('[data-act=roam]');
  assert.equal(await get('#scene', 'ready'), 'yes');
  assert.equal(await get('#roam', 'view'), 'wide');
  await shot('whole');
  await tap('[data-stop="0"]');
  await shot('bay');
  await tap('#roam [data-day="2"]');
  assert.equal(await get('#scene', 'light'), '2');
  await shot('night');
  await tap('[data-view="0"]');
  await shot('blue');
  await tap('#roam [data-day="0"]');
  await p.setViewportSize({ width: 1080, height: 675 });
  for (let i = 0; i < 6; i++) {
    if (i) await p.locator('[data-view="0"]').tap();
    await p.locator('[data-stop="' + i + '"]').tap();
    const build = p.locator('[data-view="4"]');
    for (let level = 1; level <= 3; level++) {
      await build.tap();
      assert.equal(await get('#roam', 'level'), String(level));
    }
    await tick();
    await shot('estate-' + i);
    for (let level = 4; level <= 6; level++) await build.tap();
    assert.equal(await get('#roam', 'level'), '0');
  }
  await tap('[data-view="0"]');
  await p.setViewportSize({ width: 812, height: 375 });
  await tick();
  await shot('landscape');
  await p.setViewportSize({ width: 390, height: 844 });
  await tick();
  await shot('mobile');
  await p.mouse.move(176, 353);
  await p.mouse.wheel(0, 310);
  await tick();
  await shot('zoom-out');
  await tap('[data-stop="3"]');
  await shot('volcano');
  await tap('[data-view="4"]');
  await shot('mobile-build');
  await tap('[data-view="1"]');
  await shot('frog');
  await p.locator('#roll').tap();
  await tick(1);
  assert.equal(await get('#scene', 'camera'), 'travel');
  const die = await p.locator('#diceFace i').count();
  assert.ok(die >= 1 && die <= 6);
  await shot('throw');
  await tick(die * 2 + 7);
  assert.equal(await get('#roam', 'moving'), 'false');
  assert.equal(await get('#roam', 'spot'), String(1 + die));
  await shot('arrival');
  await tap('#exit');
  assert.equal(await p.locator('#roam').count(), 0);
  assert.ok(await p.locator('[data-act=roam]').isVisible());
  assert.equal(await p.evaluate(() => localStorage.getItem('rv.jurassic.v1')), null);
  assert.deepEqual(errors, []);
  console.log('PASS offline scenery, lighting, touch, dice movement and no save written');
} finally {
  await b.close();
}
