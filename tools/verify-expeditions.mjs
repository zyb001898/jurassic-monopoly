// Exercise choices and persistence through the shipped HTML. The game engine is
// used only to prepare saved games. All subsequent moves go through the UI.
import assert from 'node:assert/strict';
import { testBrowser } from './test-browser.mjs';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ParkGame } from '../jurassic/game.js';
import { TRAILS } from '../jurassic/expeditions.js';
import { PLACES } from '../jurassic/park.js';

const source = pathToFileURL(resolve(process.argv[2] || 'play/index.html')).href;
const flat = process.env.FLAT === '1';
const folder = process.env.DEST || 'output/expedition' + (flat ? '-flat' : '');
const errors = [];
const key = 'rv.jurassic.v1';
await mkdir(folder, { recursive: true });
const browser = await testBrowser({ flat });
const page = await browser.newPage({ offline: true, viewport: { width: 1360, height: 850 } });
page.setDefaultTimeout(30000);
page.on('pageerror', (e) => {
  errors.push(e.message);
  console.error(e);
});
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 200));
});
page.on('request', (r) => {
  if (/^https?:/.test(r.url())) errors.push(r.url());
});
const $ = (s) => page.locator(s);
const button = (k) => $('[data-act="' + k + '"]:visible').first();
const act = (k) => button(k).click();
const tick = async (n = 1, dt = 343) => {
  while (n-- > 0) await page.clock.fastForward(dt);
  assert.deepEqual(errors, []);
};
const phase = () => $('#table').getAttribute('data-phase');
const state = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const shot = async (tag) => {
  await $('#dialog').evaluate((d) => Promise.all(d.getAnimations().map((a) => a.finished.catch(() => {}))));
  await page.screenshot({ path: folder + '/' + tag + '.jpg', type: 'jpeg', quality: 95, timeout: 90000 });
  assert.deepEqual(errors, []);
  console.log(tag, await phase(), (await $('#scene').getAttribute('data-camera')) || '');
};
const close = () => $('#close').click();
async function enter(k) {
  await act(k);
  await tick(4, 64);
  assert.equal(await $('#loadingPark').isVisible(), false);
  assert.equal(await $('#scene').getAttribute('data-ready'), 'yes');
}
async function restore(game) {
  await page.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [key, game.s]);
  await page.reload();
  await enter('resume');
}
async function until(wanted, limit = 12) {
  for (let n = 0; n < limit && (await phase()) !== wanted; n++) await tick(1, 671);
  assert.equal(await phase(), wanted);
}
const expectText = async (s, expr) => assert.match(await $(s).first().innerText(), expr);
async function demo() {
  await shot('lobby');
  await act('island');
  await shot('atlas');
  await close();
  await act('demos');
  await shot('demo');
  await enter('trail');
  await until('roll');
  await tick(2);
  assert.equal(await $('#scene canvas').count(), flat ? 0 : 1);
  assert.equal(await $('.tk-rows li').count(), 6);
  await shot('start');
  await $('#rollPrompt [data-act=roll]').click();
  await tick(1, 2200);
  await until('branch');
  await tick(3);
  await shot('gate');
  assert.equal(await $('button.route-option').count(), 2);
  await expectText('.story-context', /剩 6 步/);
  await expectText('[data-act="route:43"]', /下一岔口.*千层崖/);
  if (flat) await act('route:43');
  else await $('.way-sign[data-way="43"]').click();
  await tick(1, 365);
  await shot('walking');
  await until('branch');
  await tick(3);
  await shot('fork');
  await expectText('.story-context', /剩 4 步/);
  await expectText('[data-act="route:45"]', /落点.*琥珀丘/);
  await expectText('[data-act="route:46"]', /落点.*落羽坡/);
  await act('tiles');
  await shot('choices');
  assert.equal(await $('.trail-map [data-place]').count(), 64);
  assert.equal(await $('.tilegrid button').count(), 64);
  await $('.trail-map [data-place="47"]').click();
  await expectText('#modalBody', /获得风羽/);
  await shot('treasure');
  await close();
  await act('route:46');
  await until('encounter');
  await tick(4);
  await shot('encounter');
  await expectText('.story-context', /翼龙驯服者[\s\S]*亲和 1\/12/);
  await expectText('[data-act="encounter:care"]', /亲和 \+2[\s\S]*20 点券/);
  await expectText('[data-act="encounter:tour"]', /亲和 \+1[\s\S]*1 股翼龙索道/);
  await act('encounter:tour');
  await tick(1, 295);
  await shot('bond');
  await until('end');
  await tick(1, 780);
  await shot('exit');
  await act('seat:0');
  assert.equal(await $('.title-card .title-portrait').count(), 4);
  await expectText('.title-collection', /已解锁 0\/4[\s\S]*翼龙驯服者[\s\S]*亲和 2\/12/);
  await shot('titles');
  await $('.title-collection [data-act="adventure"]').click();
  assert.equal(await $('.companion-card').count(), 4);
  assert.equal(await $('.companion-card.equipped').count(), 0);
  const wing = $('.companion-card').filter({ hasText: '翼龙驯服者' });
  await expectText('.book-start', /3 \/ 7 \/ 12 点/);
  assert.match(await wing.innerText(), /未解锁[\s\S]*2\/12[\s\S]*再得 1 点解锁[\s\S]*风羽 × 1/);
  assert.equal(await wing.locator('[data-act="equip:1"]').count(), 0);
  await expectText('.district-line:nth-of-type(n)', /客流/);
  await shot('journal');
  await close();
  await act('manage');
  await shot('market');
  await expectText('.quote-row:nth-of-type(n) .stock-quote', /客流/);
  assert.match(await $('#modalBody').innerText(), /翼龙索道[\s\S]*持有 1 股[\s\S]*风崖高地 · 客流 3 级/);
  await close();
  await act('quote:1');
  await expectText('.exchange', /翼龙索道[\s\S]*风崖高地客流 3 级/);
  await shot('exchange');
  await close();
  await act('pause');
  await act('lobby');
  assert.equal(await state(), null);
}
async function coast() {
  await act('demos');
  await enter('trail');
  await until('roll');
  await $('#rollPrompt [data-act=roll]').click();
  await tick(1, 2200);
  await until('branch');
  await expectText('.route-options', /继续环岛 · 沿海招商[\s\S]*3 处地产/);
  await act('route:12');
  await until('buy');
  await act('buy');
  await until('end');
  // A player with an affordable concession must not lose it to auto-end.
  await tick(1, 5200);
  assert.equal(await phase(), 'end');
  assert.equal(await $('#endCount').count(), 0);
  await act('charter');
  await shot('charter');
  assert.equal(await $('.lot-offer').count(), 3);
  await expectText('#modalBody', /迅猛龙谷[\s\S]*预计挂牌 ¥161[\s\S]*翼龙索道 · 客流 0 → 1 级/);
  assert.equal(await $('.permit-portrait img').count(), 3);
  await act('sign:13');
  await tick(3, 321);
  assert.equal(await $('#dialog').isVisible(), false);
  assert.equal(await button('charter').count(), 0);
  assert.equal(await button('upgrade:17').count(), 0);
  if (!flat) assert.equal(await $('#scene').getAttribute('data-camera'), 'build');
  await shot('signed');
  await act('manage');
  await expectText('#modalBody', /迅猛龙谷/);
  await close();
  await act('pause');
  await act('lobby');
  assert.equal(await state(), null);
}
async function badge() {
  const g = ParkGame.start({ characters: ['naishu', 'frog'], humans: [true, false], seed: 297 });
  g.s.ownership[6] = { player: 0, level: 0, buildingType: 'residence', mortgaged: false };
  g.player.affinity[2] = 3;
  g.player.forced = 1;
  await restore(g);
  await expectText('.actionbox', /出发升级 · 精明采购/);
  await act('adventure');
  await expectText('.keeper-badge', /下次出发自动升级/);
  await shot('badge-ready');
  await close();
  await $('#rollPrompt [data-act=roll]').click();
  await until('departure');
  assert.equal((await state()).players[0].badgeRound, 1);
  assert.equal(await $('#skillShot').isVisible(), !flat);
  if (!flat) {
    await tick(3, 325);
    await expectText('#skillShot', /园长徽章[\s\S]*精明采购/);
    await shot('badge-shot');
    await act('skipSkill');
  }
  await until('buy');
  await expectText('.actionbox', /付款后返/);
  await shot('badge-buy');
  await act('buy');
  const after = await state();
  assert.equal(after.players[0].money, g.player.money - PLACES[1].price + 300);
  assert.equal(after.players[0].badgeUses, 1);
  await page.reload();
  await enter('resume');
  await act('adventure');
  await expectText('.keeper-badge', /第 1 轮获章 · 已触发 1 次/);
  await shot('badge-earned');
  await close();
  assert.equal((await state()).players[0].money, after.players[0].money);
  console.log('PASS badge in journal, departure, rebate preview, persistence and no duplicate payout');
}
async function run() {
  const start = new Date('2026-12-13T12:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(+start + 1500));
  if (flat)
    await page.addInitScript(() => {
      const ctx = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (k, ...args) {
        return k.startsWith('webgl') ? null : ctx.call(this, k, ...args);
      };
    });
  await page.goto(source);
  if (process.env.BADGE === 'only') return badge();
  if (process.env.COAST === 'only') {
    await coast();
    console.log('PASS one coastal enterprise per turn, optional investment pauses auto-end');
    return;
  }
  if (process.env.SIGNS !== 'only') {
    await demo();
    await coast();
    await badge();
  }
  if (flat) await decisions();
  else if (process.env.SIGNS) await signs();
  assert.deepEqual(errors, []);
  console.log('PASS branching UI, rewards, island map, regional economics, independent demo');
}
try {
  await run();
} catch (e) {
  console.error(
    await page
      .locator('.actionbox')
      .first()
      .textContent({ timeout: 2000 })
      .catch(() => ''),
    errors,
  );
  await page.screenshot({ path: folder + '/failure.jpg', type: 'jpeg', quality: 95 });
  throw e;
} finally {
  await browser.close();
}

async function decisions() {
  const newGame = () =>
    ParkGame.start({ characters: ['penguin', 'whale'], humans: [true, false], rounds: 20, seed: 410 });
  const t = TRAILS[2];
  const g = newGame();
  g.player.pos = t.gate;
  g.player.forced = 6;
  g.s.ownership[20] = { player: 1, level: 2, buildingType: 'residence', mortgaged: false };
  await restore(g);
  await act('roll');
  await until('branch');
  const captured = await state();
  assert.equal(captured.remaining, 6);
  await page.reload();
  await enter('resume');
  assert.equal(await phase(), 'branch');
  await act('route:' + PLACES[t.gate].next[1]);
  await until('branch');
  await act('route:' + PLACES[(await state()).players[0].pos].next[0]);
  await until('encounter');
  await page.reload();
  await enter('resume');
  assert.equal(await phase(), 'encounter');
  await act('encounter:care');
  await until('buy');
  const after = await state();
  assert.equal(after.visitors[t.group], 1);
  assert.equal(after.players[0].pos, t.exit);
  assert.equal(after.players[0].title, 2);
  assert.equal(after.players[0].affinity[2], 3);
  await act('buy');
  await act('adventure');
  await expectText('.companion-card.equipped', /霸王龙挚友[\s\S]*佩戴中 · 一阶[\s\S]*3\/12/);
  await close();
  const second = newGame(),
    p = second.player;
  p.pos = 13;
  p.forced = 2;
  p.affinity = [12, 7, 3, 6];
  p.relics = [1, 1, 1, 1];
  second.s.players[1].affinity = [0, 3, 0, 0];
  second.s.players[1].title = 1;
  p.scouting = true;
  second.s.blocks[15] = 1;
  second.s.ownership[14] = { player: 1, level: 2, buildingType: 'residence', mortgaged: false };
  await restore(second);
  await act('seat:1');
  await expectText('.title-card.worn', /翼龙驯服者[\s\S]*佩戴中 · 一阶[\s\S]*亲和 3\/12/);
  assert.equal(await $('.title-collection [data-act="adventure"]').count(), 0);
  await close();
  await act('adventure');
  await expectText('.book-cards', /梁龙守林员[\s\S]*12\/12[\s\S]*已满阶/);
  assert.equal(await $('.scout-report li').count(), 6);
  await expectText('.scout-report .barrier', /围栏/);
  await shot('scout');
  await act('equip:1');
  await expectText('.companion-card.equipped', /翼龙驯服者[\s\S]*佩戴中 · 二阶[\s\S]*7\/12/);
  await expectText('#modalBody [data-act="fly:wind"]', /多掷 1 骰并免租/);
  await act('relic:3');
  await act('relic:0');
  const inventory = (await state()).players[0];
  assert.equal(inventory.stocks[3], 2);
  assert.ok(inventory.cards.includes('build'));
  assert.equal(inventory.title, 1);
  await $('#modalBody [data-act="fly:wind"]').click();
  await act('fly:cancel');
  await act('exchange');
  await $('#dialog [data-act="quote:4"]').click();
  await act('lot:5');
  await act('trade:4:buy');
  assert.equal((await state()).market[4].orders, 5);
  await expectText('.company', /净成交 \+5 股/);
  await act('trade:4:sell');
  await close();
  assert.equal((await state()).market[4].orders, 0);
  await act('manage');
  await act('lot:5');
  await act('trade:1:buy');
  assert.equal((await state()).market[1].orders, 5);
  await expectText('.quote-row:nth-child(1) .stock-quote, .stock-quote', /净成交/);
  assert.match(await $('#modalBody').innerText(), /买卖 \+2.5%/);
  await close();
  await act('fly:wind');
  await act('roll');
  await until('moving');
  const roll = await state();
  assert.equal(roll.dice.length, 2);
  assert.equal(roll.dice[0], 2);
  assert.ok(roll.players[0].flying);
  assert.equal(roll.players[0].flightRentFree, true);
  assert.equal(roll.players[0].flights, 1);
  const rent = newGame();
  rent.player.pos = 6;
  rent.player.title = 2;
  rent.player.affinity[2] = 3;
  rent.player.relics[2] = 1;
  rent.s.visitors[1] = 4;
  rent.s.ownership[6] = { player: 1, level: 2, buildingType: 'residence', mortgaged: false };
  rent.collectProperty(6);
  assert.equal(rent.s.invoice.raw, Math.round(rent.s.invoice.list * 70 / 100));
  await restore(rent);
  await expectText('#billStage', /客流 \+20%[\s\S]*霸王龙挚友/);
  await shot('rent');
  await act('relic:2');
  assert.equal(await phase(), 'end');
  assert.equal((await state()).players[0].money, rent.player.money);
  await expectText('#billStage', /免单/);
  await restore({ s: captured });
  for (const [width, height] of [
    [1280, 720],
    [1024, 680],
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await tick();
    const clips = await page.evaluate(() =>
      Array.from(document.querySelectorAll('button.route-option'))
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return !r.width || r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight;
        })
        .map((el) => el.textContent),
    );
    assert.deepEqual(clips, [], 'branch choices on ' + width + 'px');
    await shot('fit-' + width);
  }
}

async function signs() {
  const game = ParkGame.start({ characters: ['penguin', 'whale'], humans: [true, false], seed: 99 });
  await page.setViewportSize({ width: 1280, height: 800 });
  // Reduced camera motion snaps the lens to the same endpoint as a normal transition.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const failed = [];
  for (const t of PLACES.filter((t) => t.next.length > 1)) {
    game.player.pos = t.id;
    Object.assign(game.s, { phase: 'branch', remaining: 5, moveTotal: 5, dice: [5], moveSteps: 0 });
    if (t.id === TRAILS[0].gate) await restore(game);
    else {
      await page.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [key, game.s]);
      await enter('resume');
    }
    for (const [width, height] of [
      [1280, 800],
      [1024, 690],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await tick(2, 350);
      const hit = await $('.way-sign').evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect(),
            x = Math.round(r.x + r.width / 2),
            y = Math.round(r.y + r.height / 2);
          const target = document.elementFromPoint(x, y);
          return { id: +el.dataset.way, ok: el.contains(target), x, y, over: target?.className };
        }),
      );
      if (!hit.every((x) => x.ok) || hit.length !== 2) failed.push({ id: t.id, width, hit });
      if (width === 1280 || !hit.every((x) => x.ok)) await shot('sign-' + width + '-' + t.id);
    }
    await act('pause');
    await act('lobby');
  }
  assert.deepEqual(failed, [], 'All sixteen signs can be clicked');
  console.log('PASS 8 junctions, 16 clickable signs at three viewport sizes');
}
