// Exercise the real offline HTML, including its manual lighting controls and
// exported PNG. The seed is fixed only in the pre-existing save.
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { ParkGame } from '../jurassic/game.js';
import { views } from '../jurassic/isle/spectacles.js';
const source = pathToFileURL(resolve(process.argv[2] || 'play/index.html')).href;
const folder = process.env.DEST || 'output/shows';
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-gpu-compositing'],
});
try {
  const p = await browser.newPage({ offline: true, viewport: { width: 1280, height: 800 } });
  p.setDefaultTimeout(60000);
  const issues = [];
  p.on('pageerror', (e) => {
    issues.push(String(e));
    console.error(e);
  });
  p.on('console', (m) => {
    if (m.type() === 'error' || /INVALID_OPERATION/.test(m.text())) issues.push(m.text().slice(0, 800));
  });
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) issues.push(r.url());
  });
  const stamp = new Date('2026-12-13T12:00:00Z');
  await p.clock.install({ time: stamp });
  await p.clock.pauseAt(new Date(+stamp + 2000));
  await p.goto(source);
  const $ = (selector) => p.locator(selector).first();
  const click = (selector) => $(selector).click();
  const attr = (key) => $('#scene').getAttribute('data-' + key);
  const save = () => p.evaluate(() => localStorage.getItem('rv.jurassic.v1'));
  const tick = async (n = 1, dt = 320) => {
    while (n-- > 0) await p.clock.fastForward(dt);
    assert.deepEqual(issues, []);
  };
  const snap = async (tag) => {
    await p.screenshot({ path: resolve(folder, tag + '.jpg'), type: 'jpeg', quality: 96, timeout: 90000 });
    console.log(tag, await attr('camera'), await attr('spectacle'), await attr('light'));
  };
  const g = ParkGame.start({
    characters: ['whale', 'penguin'],
    humans: [true, false],
    rounds: 20,
    seed: 187,
  });
  const s = g.s;
  s.round = 5;
  s.parkEvent = { id: 'anniversary', seq: ++s.parkEventSeq, round: s.round };
  s.handoff = null;
  const dump = JSON.stringify(s);
  await p.evaluate(
    ([data, q]) => {
      localStorage.setItem('rv.jurassic.v1', data);
      localStorage.setItem(
        'rv.jurassic.pref.v1',
        JSON.stringify({ sound: false, marketOpen: false, follow: true, speed: 0, autoEnd: false }),
      );
      localStorage.setItem('valley.island.quality', q);
    },
    [dump, process.env.Q || 'auto'],
  );
  await p.reload();
  await click('[data-act="roam"]');
  await tick(3);
  const directory = () => click('#directoryKeys [data-directory="shows"]');
  for (const [i, v] of views.entries()) {
    await directory();
    assert.equal(await p.locator('#pagesBody [data-show]').count(), 6);
    assert.equal(
      await p.locator('#pagesBody [aria-pressed=true]').getAttribute('data-show'),
      views[i - 1]?.id || 'clear',
    );
    if (!i) await snap('guide');
    await click('[data-show="' + v.id + '"]');
    await tick(4);
    assert.equal(await attr('camera'), 'festival');
    assert.equal(await attr('spectacle'), v.id);
    assert.equal(await attr('light'), String(v.day));
    await p.keyboard.press('p');
    assert.ok(await $('#photos').isVisible());
    if (v.id === 'anniversary') {
      const wait = p.waitForEvent('download');
      await click('#save');
      const dl = await wait;
      assert.equal(dl.suggestedFilename(), '河谷大富翁-园区周年庆.png');
      const file = resolve(folder, 'photo.png');
      await dl.saveAs(file);
      const png = await readFile(file);
      assert.equal(png.readUInt32BE(0), 0x89504e47);
      assert.ok(png.readUInt32BE(16) > 640 && png.length > 100000);
    }
    await snap('tour-' + v.id);
    await p.keyboard.press('p');
    assert.ok(await $('#photos').isHidden());
    assert.equal(await save(), dump);
  }
  await p.keyboard.press('t');
  await tick();
  assert.equal(await attr('light'), '0');
  assert.equal(await attr('spectacle'), 'anniversary');
  await directory();
  await click('[data-show="clear"]');
  await tick();
  assert.equal(await attr('camera'), 'wide');
  assert.equal(await attr('spectacle'), '');
  await directory();
  await click('[data-show="storm"]');
  await tick(2);
  await click('#exit');
  assert.equal(await save(), dump);
  await click('[data-act="resume"]');
  await tick(6);
  assert.equal(await attr('camera'), 'wide');
  assert.equal(await attr('spectacle'), 'anniversary');
  assert.equal(await attr('light'), '2');
  assert.ok(await $('#parkEventCard').isVisible());
  await click('#watchEvent');
  await tick(4);
  assert.equal(await attr('camera'), 'festival');
  assert.ok(await $('#parkEventCard').isHidden());
  await snap('match-night');
  await click('[data-cam="light"]');
  await tick(4);
  assert.equal(await attr('light'), '0');
  assert.equal(await attr('spectacle'), 'anniversary');
  await click('#watchEvent');
  assert.equal(await attr('camera'), 'wide');
  assert.equal(JSON.parse(await save()).seed, s.seed);
  assert.equal(JSON.parse(await save()).players[0].money, s.players[0].money);
  await click('#watchEvent');
  await click('#rollPrompt .roll-cta');
  await tick(1, 128);
  // Even the brief departure settlement must not snap back to the overview.
  assert.equal(await attr('camera'), 'travel');
  await tick(1, 160);
  assert.equal(await attr('camera'), 'travel');
  const after = JSON.parse(await save());
  assert.equal(after.phase, 'moving');
  assert.deepEqual(after.dice, [5]);
  assert.ok(await $('#watchEvent').isHidden());
  assert.deepEqual(issues, []);
  console.log(
    'PASS five displays, night, PNG, reset, unchanged save, manual light, event camera, automatic follow',
  );
} finally {
  await browser.close();
}
