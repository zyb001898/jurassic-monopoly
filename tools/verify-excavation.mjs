// Validate the shipped demo, then interrupt a real dig before and after settlement.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ParkGame } from '../jurassic/game.js';
import { testBrowser } from './test-browser.mjs';

const folder = process.env.DEST || 'output/excavation';
await mkdir(folder, { recursive: true });
const browser = await testBrowser();
try {
  const desktop = { width: 1360, height: 900 };
  const p = await browser.newPage({ offline: true, viewport: desktop });
  const errors = [], key = 'rv.jurassic.v1';
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (req) => {
    if (/^https?:/.test(req.url())) errors.push(req.url());
  });
  const $ = (selector) => p.locator(selector);
  const act = (name) => $('[data-act="' + name + '"]:visible').first().click();
  const save = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  const tick = async () => {
    for (let i = 0; i < 6; i++) await p.clock.fastForward(75);
    assert.deepEqual(errors, []);
  };
  const resume = async () => {
    await p.reload();
    await act('resume');
    await tick();
  };
  const capture = async (selector, file) => {
    await $(selector).screenshot({ path: folder + '/' + file + '.png', animations: 'disabled' });
  };
  const layouts = async (selector, name) => {
    for (const [width, height] of [[1360, 900], [390, 844], [812, 375]]) {
      await p.setViewportSize({ width, height });
      await tick();
      const issue = await $(selector).evaluate((el) => {
        if (el.scrollWidth > el.clientWidth + 1) return 'horizontal overflow';
        for (const icon of el.querySelectorAll('.title-portrait')) {
          const { width, height } = icon.getBoundingClientRect();
          if (height < 36 || Math.abs(width - height) > 1) return 'undersized portrait';
        }
        for (const b of el.querySelectorAll('.dig-actions button, .dig-rock')) {
          const r = b.getBoundingClientRect();
          if (!b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
            return 'covered button ' + b.innerText;
        }
        return '';
      });
      await capture(selector, name + '-' + width);
      assert.equal(issue, '', name + ' ' + width + ' ' + issue);
    }
    await p.setViewportSize(desktop);
    await tick();
  };
  const now = Date.now();
  await p.clock.install({ time: new Date(now) });
  await p.clock.pauseAt(new Date(now + 1200));
  await p.goto(pathToFileURL(resolve(process.argv[2] || 'play/index.html')).href);
  const game = ParkGame.start({ characters: ['frog', 'whale'], humans: [true, false], seed: 109 });
  game.player.pos = 33;
  game.player.affinity = [12, 2, 3, 0];
  game.land();
  game.s.excavation.rocks = ['tooth', 'skull', 'plant'];
  await p.evaluate(([k, s]) => {
    localStorage.setItem(k, JSON.stringify(s));
    localStorage.setItem('rv.jurassic.pref.v1', JSON.stringify({ autoEnd: true, sound: false, speed: 0 }));
  }, [key, game.s]);
  await p.reload();
  await act('demos');
  await $('#modalBody').evaluate(el => { el.scrollTop = el.scrollHeight; });
  await act('museum');
  await tick();
  assert.equal(await $('.dig-rock').count(), 3);
  assert.match(await $('[data-act="dig:1"]').innerText(), /火山岩/);
  await layouts('.dig-card', 'rocks');
  await act('dig:1');
  await tick();
  assert.match(await $('.dig-finding').innerText(), /霸王龙头骨[\s\S]*1,500[\s\S]*亲和度 \+4/);
  await layouts('.dig-card', 'skull');
  await act('dig:donate');
  await tick();
  assert.ok(await $('#excavationStage').isHidden());
  await p.clock.fastForward(5500);
  await p.getByRole('button', { name: '查看称号', exact: true }).click();
  assert.equal(await $('#modalBody').evaluate(el => el.scrollTop), 0);
  assert.match(await $('.title-collection').innerText(), /霸王龙挚友[\s\S]*佩戴中 · 一阶[\s\S]*4\/12[\s\S]*再得 3 点升二阶/);
  await layouts('#modalBody', 'sheet');
  await capture('.title-collection', 'demo-titles');
  await $('.title-collection [data-act="adventure"]').click();
  assert.match(await $('.companion-card.equipped').innerText(), /霸王龙挚友[\s\S]*90%/);
  assert.deepEqual(await save(), game.s, 'Demo must leave the real game untouched');
  console.log('PASS choice, donation, title portrait, handbook and responsive layouts');
  await p.evaluate(() => {
    localStorage.setItem('rv.jurassic.pref.v1', JSON.stringify({ autoEnd: false, sound: false, speed: 0 }));
  });
  await resume();
  assert.deepEqual((await save()).excavation, game.s.excavation);
  await act('dig:1');
  const opened = await save();
  assert.equal(opened.excavation.prize, 'skull');
  await resume();
  assert.deepEqual((await save()).excavation, opened.excavation);
  await act('dig:donate');
  const donated = await save();
  assert.equal(donated.phase, 'end');
  assert.equal(donated.excavation, null);
  assert.equal(donated.players[0].affinity[2], 7);
  await resume();
  assert.deepEqual(await save(), donated);
  await act('seat:0');
  await capture('.title-collection', 'titles');
  await $('#modalBody').evaluate(el => { el.scrollTop = el.scrollHeight; });
  await $('#close').click();
  await act('seat:1');
  assert.equal(await $('#modalBody').evaluate(el => el.scrollTop), 0);
  assert.equal(await $('.title-collection [data-act]').count(), 0);
  await p.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [key, opened]);
  await resume();
  await act('dig:sell');
  await resume();
  const sold = await save();
  assert.equal(sold.players[0].money, game.player.money + 1500);
  assert.equal(sold.players[0].affinity[2], 3);
  assert.equal(sold.phase, 'end');
  assert.deepEqual(errors, []);
  console.log('PASS real save, reload before and after claim, tier 2, other player and sale');
} finally {
  await browser.close();
}
