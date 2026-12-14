// The guide is exercised through its real Shadow DOM, times advance through
// requestAnimationFrame. No game object or private hooks are exposed to tests.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { ORDER } from '../jurassic/park.js';
import { TRAILS } from '../jurassic/expeditions.js';
const source = process.argv[2] || 'play/index.html';
const folder = process.env.DEST || 'output/guide';
await mkdir(folder, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-gpu-compositing'],
});
try {
  const p = await b.newPage({ offline: true, viewport: { width: 1280, height: 800 } });
  p.setDefaultTimeout(60000);
  const errors = [];
  p.on('pageerror', (e) => {
    console.error(e);
    errors.push(String(e));
  });
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 400));
  });
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  const start = new Date('2026-12-13T12:00:00Z');
  await p.clock.install({ time: start });
  await p.clock.pauseAt(new Date(+start + 2000));
  await p.goto(pathToFileURL(resolve(source)).href);
  const root = p.locator('#roam');
  const tour = (s) => root.locator(s).first();
  const attr = (k) => root.getAttribute('data-' + k);
  const click = (s) => tour(s).click();
  const tick = async (n = 1, ms = 320) => {
    while (n-- > 0) await p.clock.fastForward(ms);
  };
  const shot = async (name) => {
    await p.screenshot({ path: folder + '/' + name + '.jpg', type: 'jpeg', quality: 95, timeout: 90000 });
    assert.deepEqual(errors, []);
    console.log(name, await attr('actor'), await attr('view'), await attr('spot'));
  };
  const show = (key) => click('#directoryKeys [data-directory="' + key + '"]');
  await p.locator('[data-act="roam"]').first().click();
  await tick(2);
  assert.equal(await p.locator('#loadingPark').isVisible(), true);
  await tick();
  assert.equal(await p.locator('#scene').getAttribute('data-ready'), 'yes');
  assert.equal(await p.locator('#loadingPark').isHidden(), true);
  await shot('wide');
  await show('crew');
  await shot('crew');
  assert.equal(await root.locator('[data-actor]').count(), ORDER.length);
  await click('[data-actor="whale"]');
  await tick(3);
  await shot('whale');
  assert.equal(await attr('actor'), 'whale');
  await click('#act');
  await tick(2, 795);
  await shot('bowl');
  await show('crew');
  await click('[data-actor="penguin"]');
  await tick(3);
  await shot('penguin');
  await click('#act');
  await tick(2, 806);
  await shot('chirp');
  await show('field');
  await shot('field');
  assert.equal(await root.locator('[data-specimen]').count(), 14);
  await click('[data-specimen="13"]');
  await tick(4);
  await shot('raptor');
  assert.equal(await attr('spot'), '13');
  await show('atlas');
  await shot('map');
  assert.equal(await root.locator('[data-place]').count(), 64);
  await click('[data-place="43"]');
  await tick(2, 690);
  assert.equal(await attr('moving'), 'true');
  await click('#stopJourney');
  await show('trail');
  await shot('destinations');
  await click('[data-trail="1"]');
  await tick(5, 698);
  assert.equal(await attr('view'), 'junction');
  await shot('fork');
  await click('[data-route="1"]');
  await tick(9, 729);
  assert.equal(await attr('moving'), 'false');
  assert.equal(await attr('spot'), String(TRAILS[1].exit));
  assert.equal(await attr('companion'), TRAILS[1].companion);
  await tick(2);
  await shot('companion');
  await show('crew');
  await click('[data-actor="naicha"]');
  await click('#laughBtn');
  await tick(2, 995);
  await shot('laugh');
  await click('#quality');
  assert.equal(await p.locator('#scene').getAttribute('data-quality'), 'cinema');
  await tick();
  await shot('cinema');
  await click('#quality');
  await tick();
  assert.equal(await p.locator('#scene').getAttribute('data-quality'), 'smooth');
  await click('#exit');
  assert.equal(await root.count(), 0);
  assert.equal(await p.evaluate(() => localStorage.getItem('rv.jurassic.v1')), null);
  assert.deepEqual(errors, []);
  console.log('PASS guide, skill poses, field guide, trail, companion, quality changes, save isolation');
} finally {
  await b.close();
}
