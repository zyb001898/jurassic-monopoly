import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { testBrowser, assertFirstPaint } from './test-browser.mjs';
import { ParkGame } from '../jurassic/game.js';

const url = pathToFileURL(resolve(process.argv[2] || 'play/index.html')).href;
const diceEngine = process.env.QA_DICE_ENGINE;
const browser = await testBrowser({ engine: diceEngine || 'chromium' });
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
let frozenPage;
async function enter(p, action) {
  await act(p, action);
  if (p === frozenPage) {
    // A clock restored across reload can begin between paint ticks. Advance through both paints.
    for (let frame = 0; frame < 8 && await p.locator('#loadingPark').isVisible(); frame++)
      await p.clock.runFor(32);
    assert.deepEqual(errors, []);
  }
  await p.locator('#loadingPark').waitFor({ state: 'hidden' });
}
async function restore(p, g) {
  await p.evaluate((s) => localStorage.setItem('rv.jurassic.v1', JSON.stringify(s)), g.s);
  await p.reload();
  await enter(p, 'resume');
}
// Sample the visible face, because a cube with hidden pips still has all six faces in the DOM.
async function visiblePips(die) {
  const png = await die.screenshot({ scale: 'css' });
  return die.page().evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    const result = [];
    for (const y of [0.25, 0.5, 0.75]) {
      for (const x of [0.25, 0.5, 0.75]) {
        const [r, g, b] = ctx.getImageData(
          Math.floor(canvas.width * x),
          Math.floor(canvas.height * y),
          1,
          1,
        ).data;
        result.push(r < 125 && g < 145 && b < 125 ? 'pip' : r > 190 && g > 165 ? 'ivory' : 'other');
      }
    }
    bitmap.close();
    return result;
  }, png.toString('base64'));
}

async function assertRenderedFaces(p, tray, faces) {
  for (const [i, n] of faces.entries()) {
    for (const dice of [tray.locator('.die-view'), p.locator('.roll-receipt .die-view')]) {
      const slots = await visiblePips(dice.nth(i));
      assert.ok(!slots.includes('other'), 'unexpected material on die ' + n + ': ' + slots);
      assert.equal(slots.filter((slot) => slot === 'pip').length, n, 'visible pips for die ' + n);
    }
  }
}

async function verifySettledDice(p) {
  for (const motion of ['reduce', 'no-preference']) {
    await p.emulateMedia({ reducedMotion: motion });
    for (const human of [true, false]) {
      for (const faces of [[1, 2, 3], [4, 5, 6]]) {
        const g = game([human, !human]);
        g.s.phase = 'moving';
        g.s.dice = faces;
        g.s.moveTotal = g.s.remaining = faces.reduce((sum, n) => sum + n, 0);
        await restore(p, g);
        const tray = p.locator('#rollStage');
        await tray.waitFor();
        if (motion === 'no-preference') {
          // The page clock holds the turn. Let the browser compositor finish the actual roll.
          await tray.locator('.settled-face').last().waitFor();
          assert.ok(await tray.locator('.die-cube').last().isHidden());
        }
        await assertRenderedFaces(p, tray, faces);
      }
    }
  }
  console.log('PASS ' + diceEngine + ' large/AI dice and receipts, normal/reduced motion, faces 1–6');
}

async function verifyMobileAuction(p) {
  const g = game();
  g.player.pos = 1;
  g.s.phase = 'buy';
  await p.setViewportSize({ width: 390, height: 844 });
  await restore(p, g);
  await act(p, 'skipBuy');
  // Let the island draw at the auction layout's size before the first bid.
  await p.clock.fastForward(96);
  // Keep the original nodes. A locator would silently match replacement buttons.
  const buttons = await p.evaluateHandle(() =>
    ['bid', 'bid:100', 'bid:500', 'passBid'].map((key) => document.querySelector('[data-act="' + key + '"]')),
  );
  const inspect = () => buttons.evaluate((nodes) => {
    const canvas = document.querySelector('#scene canvas');
    const { width, height } = canvas.getBoundingClientRect();
    return {
      size: [width, height, canvas.width, canvas.height],
      disabled: nodes.map((b) =>
        b?.isConnected && b.checkVisibility({ visibilityProperty: true, opacityProperty: true }) ? b.disabled : null,
      ),
    };
  });
  const initial = await inspect();
  assert.deepEqual(initial.disabled, Array(4).fill(false));
  for (const price of [620, 660]) {
    await act(p, 'bid');
    assert.equal((await getState(p)).auction.actor, 1);
    await p.clock.fastForward(96);
    assert.deepEqual(await inspect(), { size: initial.size, disabled: Array(4).fill(true) });
    await p.clock.fastForward(1500);
    const { actor, bid } = (await getState(p)).auction;
    assert.deepEqual([actor, bid], [0, price]);
    assert.deepEqual(await inspect(), initial);
  }
  await act(p, 'passBid');
  const result = await getState(p);
  assert.deepEqual(
    [result.phase, result.ownership[1].player, result.players[1].money],
    ['end', 1, g.s.players[1].money - 660],
  );
  console.log('PASS mobile auction keeps the board and bid buttons stable through AI bids and settlement');
}

async function verifyHotseatAndResults(p) {
  const hot = game([true, true]);
  hot.player.pos = 1;
  hot.s.phase = 'buy';
  hot.giveCard(hot.player, 'recover');
  await restore(p, hot);
  await p.locator('#handoffStage').waitFor();
  assert.ok(await p.locator('[data-act="inventory"]').isDisabled());
  await act(p, 'pause');
  await act(p, 'close');
  await act(p, 'log');
  assert.match(await p.locator('#modalBody').innerText(), /获得一张道具卡/);
  assert.doesNotMatch(await p.locator('#modalBody').innerText(), /野生狗奶|野果能量包/);
  await p.locator('#close').click();
  await act(p, 'accept');
  await act(p, 'skipBuy');
  assert.equal((await getState(p)).phase, 'auction');
  await act(p, 'bid');
  assert.equal((await getState(p)).handoff.playerId, 1);
  await p.clock.runFor(4200);
  assert.equal((await getState(p)).auction.actor, 1);
  await p.reload();
  await enter(p, 'resume');
  assert.ok(await p.locator('#handoffStage').isVisible());
  await act(p, 'accept');
  await act(p, 'passBid');
  assert.equal((await getState(p)).ownership[1].player, 0);
  await act(p, 'accept');
  assert.ok(await p.locator('#showFrame').isHidden(), 'ordinary commerce has no stage');
  await p.locator('#scene').focus();
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('Enter');
  assert.ok(await p.locator('#modalBody [data-act="plot:2"]').evaluate((b) => b === document.activeElement));
  await p.keyboard.press('Enter');
  assert.equal(await p.locator('#modalTitle').innerText(), '地价与租金');
  assert.equal(await p.locator('.plot-table tbody tr').count(), 6, 'empty lot to level 5');
  await p.locator('#close').click();
  assert.match(await p.locator('#marketBoard').innerText(), /园区股市[\s\S]*河谷园艺[\s\S]*古海航运/);
  hot.s.players[1].blade = 1;
  hot.drawCard('chance', 0);
  await restore(p, hot);
  assert.ok(await p.locator('#cardStage').isHidden());
  await act(p, 'accept');
  await act(p, 'passCard');
  assert.equal((await getState(p)).handoff.playerId, 0);
  assert.ok(await p.locator('#cardStage').isHidden());
  await act(p, 'accept');
  assert.equal(await p.locator('#showFrame').getAttribute('data-kind'), 'chance');
  await act(p, 'flip');
  const card = p.locator('.card-front h4');
  assert.ok((await card.innerText()).length > 0);

  const match = ParkGame.start({ characters: ['penguin', 'dog', 'whale'], humans: [],
    difficulty: 'hard', randomStart: true, rounds: 30, seed: 909 });
  for (let i = 0; i < 15000 && match.s.phase !== 'finished'; i++) assert.ok(match.aiMove());
  assert.equal(match.s.phase, 'finished');
  await restore(p, match);
  assert.equal(await p.locator('.result-seat').count(), 3);
  assert.equal(await p.locator('.result-seat > dl div').count(), 18);
  // 收支明细逐项相加等于净资产。
  const sums = await p.locator('.result-seat').evaluateAll((seats) => seats.map((seat) => {
    const num = (el) => Number(el.textContent.replace(/[^\d-]/g, ''));
    return [num(seat.querySelector('strong')), [...seat.querySelectorAll('.breakdown dd')].reduce((n, d) => n + num(d), 0)];
  }));
  for (const [total, sum] of sums) assert.equal(sum, total);
  assert.match(await p.locator('.podium h3').innerText(), new RegExp(match.char(match.leaders()[0]).name));
  await shot(p, 'results');
  await enter(p, 'rematch');
  const next = await getState(p);
  assert.equal(next.round, 1);
  assert.equal(next.maxRounds, 30);
  assert.equal(next.randomStart, true);
  assert.equal(next.difficulty, 'hard');
  assert.deepEqual(next.players.map((p) => p.character), ['penguin', 'dog', 'whale']);
  assert.ok(next.players.every((p) => !p.human && p.money === 4800));
  await act(p, 'pause');
  await act(p, 'autoFast');
  assert.match(await p.locator('[data-act="autoFast"]').innerText(), /开/);
  await act(p, 'close');
  assert.match(await p.locator('#speedLabel').innerText(), /自动/);

  const stock = game();
  Object.assign(stock.s.market[0], { previous: 100, price: 115, history: [95, 100, 115] });
  await restore(p, stock);
  assert.match(await p.locator('#marketBoard .tk-rows li').first().innerText(), /¥115[\s\S]*▲ 15%/);
  for (const target of ['manage', 'seat:1']) {
    await act(p, target);
    assert.match(await p.locator('#modalBody .stock-quote').first().innerText(), /涨 15/);
    assert.match(await p.locator('#modalBody .spark').first().getAttribute('aria-label'), /95、100、115/);
    await p.locator('#close').click();
  }
  await act(p, 'pause');
  await act(p, 'lobby');
  await act(p, 'setup');
  await act(p, 'count:2');
  await p.locator('[data-seat="0"]').selectOption('penguin');
  await p.locator('[data-human="1"]').selectOption('human');
  await p.locator('#difficulty').selectOption('easy');
  await p.locator('#firstSeat').selectOption('random');
  await p.locator('#rounds').selectOption('10');
  await act(p, 'close');
  assert.equal(await p.locator('#coverParty img').count(), 2);
  await act(p, 'start');
  await enter(p, 'new');
  const configured = await getState(p);
  assert.equal(configured.maxRounds, 10);
  assert.equal(configured.difficulty, 'easy');
  assert.ok(configured.randomStart && configured.handoff);
  assert.equal(configured.players[0].character, 'penguin');
  assert.ok(configured.players.every((p) => p.human));
  const broken = structuredClone(configured);
  delete broken.market;
  await p.evaluate((s) => localStorage.setItem('rv.jurassic.v1', JSON.stringify(s)), broken);
  await p.reload();
  assert.equal(await p.locator('[data-act="resume"]').count(), 0);
  await enter(p, 'start');
  assert.equal((await getState(p)).round, 1);
  console.log('PASS configured lobby, hotseat auction and interception, private handoff restore, market quotes, offline rematch');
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
async function verifyBrowser() {
  const p = await boardPage(!diceEngine);
  // Freeze the clock between the roll and its first hop, even on a busy test host.
  const epoch = new Date('2026-01-01T12:00:00Z');
  frozenPage = p;
  await p.clock.install({ time: epoch });
  await p.clock.pauseAt(new Date(epoch.getTime() + 500));
  if (diceEngine) {
    await verifySettledDice(p);
    assert.deepEqual(errors, []);
    assert.deepEqual(network, []);
    return;
  }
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
  await enter(p, 'resume');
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
  await act(p, 'bankTerm:0');
  for (const [operation, n] of [
    ['deposit', 300],
    ['withdraw', 100],
    ['borrow', 600],
  ]) {
    await p.locator('#bankAmount').fill(String(n));
    await act(p, 'bank:' + operation);
    assert.match(await p.locator('.bank-status').innerText(), new RegExp(String(n)));
  }
  assert.match(await p.locator('.loan-row').innerText(), /第 \d+ 轮自动还 ¥720/);
  // 存入 300、取出 100 后剩 200，每轮 0.5% → 下一轮利息 1 元
  assert.match(await p.locator('.deposit-rate').innerText(), /每轮 0.5%[\s\S]*下一轮利息约 ¥1/);
  await shot(p, 'bank');
  await act(p, 'repayLoan:0');
  assert.match(await p.locator('.bank-status').innerText(), /提前还清/);
  const player = (await getState(p)).players[0];
  // 5 轮期 20%，提前在第 1 轮还清按 1/5 计息：600 × 1.04 = 624
  assert.deepEqual([player.money, player.deposit, player.loan, player.loans.length], [4576, 200, 0, 0]);
  for (const bad of ['0', '3001', '1.5']) {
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
  await p.locator('#close').click();
  // 经营面板：挑一块地抵押，标出「已抵押」，再赎回。
  g.s.ownership[4] = { player: 0, level: 1, buildingType: 'residence', mortgaged: false };
  Object.assign(g.player, { pos: 4, money: 3000 });
  await restore(p, g);
  await act(p, 'manage');
  await act(p, 'mortgageAsk:4');
  assert.equal(await p.locator('#modalTitle').innerText(), '抵押地产');
  await act(p, 'mortgage:4');
  assert.match(await p.locator('#modalBody').innerText(), /已抵押 · 租金减半/);
  assert.equal((await getState(p)).ownership[4].mortgaged, true);
  await act(p, 'redeem:4');
  assert.equal((await getState(p)).ownership[4].mortgaged, false);
  await p.locator('#close').click();
  console.log(
    'PASS bank entry, deposit/withdraw, termed loan and early repayment, limits, closing day, mortgage and redeem, pause/resume dice, flat board signs',
  );

  // Restore before the first hop and inspect both the large and the compact computer tray.
  for (const [faces, human, speed] of [
    [[1, 2, 3], true, 2],
    [[4, 5, 6], true, 2],
    [[6, 2], false, 1],
  ]) {
    await p.evaluate(
      (speed) => localStorage.setItem('rv.jurassic.pref.v1', JSON.stringify({ speed })),
      speed,
    );
    const rolled = game([human, !human]);
    rolled.s.phase = 'moving';
    rolled.s.dice = faces;
    rolled.s.remaining = rolled.s.moveTotal = faces.reduce((a, b) => a + b);
    rolled.s.moveSteps = 0;
    rolled.player.reverse = true;
    await restore(p, rolled);
    const tray = p.locator('#rollStage');
    await tray.waitFor();
    assert.equal(await p.locator('#showFrame').getAttribute('data-kind'), 'dice');
    assert.equal(await tray.evaluate((el) => el.classList.contains('compact')), !human);
    assert.equal(await tray.locator('strong').evaluate((el) => getComputedStyle(el).opacity), '1');
    assert.match(await tray.innerText(), new RegExp('倒退 ' + rolled.s.moveTotal + ' 格'));
    assert.match(await p.locator('.actionbox h3').innerText(), /倒退/);
    await tray.evaluate((el) => el.getAnimations({ subtree: true }).forEach((a) => a.finish()));
    await assertRenderedFaces(p, tray, faces);
    if (screenshots && faces[0] === 4)
      await tray
        .locator('.roll-card')
        .screenshot({ path: resolve(screenshots, 'settled-456.png') });
    await p.clock.runFor(700);
    assert.ok(await tray.isVisible(), 'settled dice remain readable at top speed');
    await tray.locator('.roll-card').click();
    assert.ok(await tray.isHidden());
    assert.ok(await p.locator('#showFrame').isHidden());
    assert.match(
      await p.locator('.roll-receipt').innerText(),
      new RegExp('= ' + rolled.s.moveTotal + ' 点'),
    );
    await p.clock.runFor(550);
    assert.ok((await getState(p)).moveSteps > 0);
  }
  for (const motion of ['no-preference', 'reduce']) {
    await p.emulateMedia({ reducedMotion: motion });
    const cards = game();
    cards.drawCard('fate', 0);
    while (cards.s.phase === 'intercept') cards.intercept(false); // 刀盾狗开局带刀
    await restore(p, cards);
    const inner = p.locator('#cardStage .card-inner');
    const facing = () =>
      inner.evaluate((el) => {
        const transform = getComputedStyle(el).transform;
        return transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).m33;
      });
    assert.equal(await p.locator('#showFrame').getAttribute('data-kind'), 'fate');
    assert.equal(await p.locator('#cardStage .card-front').count(), 0);
    assert.doesNotMatch(await p.locator('#table').innerText(), /打碎恐龙蛋/);
    assert.ok((await facing()) > 0, 'face-down card must show its back');
    await act(p, 'flip');
    await inner.evaluate((el) => el.getAnimations().forEach((a) => a.finish()));
    assert.ok((await facing()) < 0, 'revealed card must show its front even with reduced motion');
    assert.match(await p.locator('.card-front').innerText(), /打碎恐龙蛋/);
    if (motion === 'reduce') await shot(p, 'card-revealed');
  }
  const six = ParkGame.start({
    characters: ['frog', 'whale', 'dog', 'penguin', 'naidan', 'naichong'],
    humans: [true],
    seed: 187,
  });
  for (const [width, height] of [
    [1024, 768],
    [390, 844],
    [812, 375],
  ]) {
    await p.setViewportSize({ width, height });
    await restore(p, six);
    const fits = await p.locator('.seat').evaluateAll((seats) =>
      seats.map((seat) => {
        const box = seat.getBoundingClientRect();
        const text = document.createRange();
        text.selectNodeContents(seat.querySelector('b'));
        const amount = text.getBoundingClientRect();
        return amount.left >= box.left && amount.right <= box.right + 1;
      }),
    );
    assert.deepEqual(fits, Array(6).fill(true), 'seat balances fit at ' + width);
  }
  await p.locator('#panel [data-act="roll"]').click();
  await p.clock.runFor(400);
  assert.ok(await p.locator('#rollStage').isVisible(), 'landscape panel roll button starts a roll');
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.evaluate(() => localStorage.removeItem('rv.jurassic.pref.v1'));
  console.log(
    'PASS rendered pips 1–6, immediate fast result, reverse movement, retained readout, hidden and revealed cards',
  );
  await verifyHotseatAndResults(p);
  await p.evaluate(() => localStorage.removeItem('rv.jurassic.pref.v1'));
  frozenPage = null;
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
  assert.equal(await p.locator('.feed-toggle').getAttribute('aria-expanded'), 'false');
  await act(p, 'feed');
  assert.equal(await p.locator('.feed-toggle').getAttribute('aria-expanded'), 'true');
  assert.match(await p.locator('#feedList').innerText(), /第 3 步/);
  assert.ok(await p.locator('#feedList').evaluate((e) => parseFloat(getComputedStyle(e).fontSize) >= 16));
  await p.locator('[data-cam="plus"]').click();
  assert.equal(await p.locator('.feed-toggle').getAttribute('aria-expanded'), 'true');
  const mapBounds = await p.locator('.mapframe').boundingBox();
  const feedBounds = await p.locator('#aiFeed').boundingBox();
  assert.ok(feedBounds.x >= mapBounds.x + mapBounds.width - 1);
  await shot(p, 'pinned-history');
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
  assert.equal(await p.locator('.feed-toggle').getAttribute('aria-expanded'), 'true');
  console.log('PASS computer movement cadence, public log, pause for human interception');
  await p.context().close();

  const web = await boardPage(false);
  // A real WebGL frame on a software-only runner can outlast the dice card.
  // Advance to its hold interval and inspect all three dice on the same frame.
  frozenPage = web;
  await web.clock.install({ time: epoch });
  await web.clock.pauseAt(new Date(epoch.getTime() + 500));
  const scene = game();
  scene.player.pos = 7;
  scene.player.vehicle = 2;
  scene.player.diceCount = 3;
  await restore(web, scene);
  assert.equal(await web.locator('#scene canvas').count(), 1);
  assert.equal(await web.locator('#scene').getAttribute('data-detail'), 'overview');
  await assertFirstPaint(web);
  await shot(web, 'overview');
  await web.locator('[data-cam="plus"]').click();
  assert.equal(await web.locator('#scene').getAttribute('data-detail'), 'near');
  await shot(web, 'near');
  await web.locator('[data-cam="home"]').click();
  assert.equal(await web.locator('#scene').getAttribute('data-detail'), 'overview');
  assert.match(await web.locator('#dicePick').innerText(), /丛林吉普[\s\S]*3 骰/);
  assert.ok(await web.locator('#dicePick [data-act="diceCount:3"]').evaluate((b) => b.classList.contains('on')));
  await web.locator('#rollPrompt .roll-cta').click();
  await web.clock.fastForward(1150);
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
  await verifyMobileAuction(web);
  await web.clock.resume();
  frozenPage = null;
  for (const [width, height] of [
    [390, 844],
    [812, 375],
  ]) {
    await web.setViewportSize({ width, height });
    await restore(web, scene);
    const shortLandscape = width > height;
    assert.equal(await web.locator('#rollPrompt').isVisible(), !shortLandscape);
    if (shortLandscape) assert.ok(await web.locator('#panel [data-act="roll"]').isVisible());
    for (const name of ['地格索引', '园区图鉴', '菜单']) {
      assert.ok(
        await web.locator('.mapnav').getByRole('button', { name, exact: true }).isVisible(),
      );
    }
    assert.ok(await web.locator('#speedLabel').isVisible());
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
    await web
      .locator('#dialog')
      .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    const bankAction = await web.locator('[data-act="bank:deposit"]').boundingBox();
    assert.ok(bankAction.height >= 44 && bankAction.width >= 44);
    await web.locator('#close').click();
    await web.locator('[data-cam="plus"]').click();
    await shot(web, 'map-' + width);
  }
  await web.locator('.mapnav [data-act="codex"]').click();
  await web.waitForFunction(() => {
    const canvas = document.getElementById('codexCanvas');
    return (
      canvas &&
      Math.abs(canvas.width / canvas.height - canvas.clientWidth / canvas.clientHeight) < 0.02
    );
  });
  await web.locator('#close').click();

  // A lost WebGL context must preserve both the pawns and the selected tile,
  // even when the human keeps the same turn and no new game render is requested.
  await web
    .locator('#scene canvas')
    .evaluate((c) => c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await web.locator('.flatboard button').nth(7).waitFor();
  assert.equal(await web.locator('.flatboard button').count(), 36);
  const bankTile = web.locator('.flatboard button').nth(7);
  assert.match(await bankTile.innerText(), /●1/);
  assert.equal(await bankTile.evaluate((el) => el.style.outlineStyle), 'solid');
  await web.locator('.flatboard button').nth(1).click();
  assert.match(await web.locator('#fieldnote').innerText(), /梁龙/);
  console.log(
    'PASS offline WebGL, map-centered three dice, zoom details, desktop and mobile viewport controls',
  );
  await web.context().close();

  // Nothing left to do: the turn ends by itself after 3 s unless the player holds it.
  const idle = await boardPage(false);
  const quiet = game();
  quiet.player.pos = 2;
  quiet.s.phase = 'end';
  // The countdown starts as soon as the park has loaded, which on a slow software renderer
  // can be later than any Playwright round trip. Watch for it inside the page instead.
  await idle.evaluate((st) => localStorage.setItem('rv.jurassic.v1', JSON.stringify(st)), quiet.s);
  await idle.reload();
  await idle.evaluate(() => {
    window.__held = new Promise((resolve) => {
      const watch = new MutationObserver(() => {
        const count = document.getElementById('endCount');
        if (!count || !/[1-3] 秒/.test(count.textContent)) return;
        watch.disconnect();
        document.querySelector('[data-act="holdEnd"]').click();
        resolve(count.textContent);
      });
      watch.observe(document.body, { subtree: true, childList: true, characterData: true });
    });
  });
  await enter(idle, 'resume');
  assert.match(await idle.evaluate(() => window.__held), /[1-3] 秒/);
  await idle.waitForTimeout(3400);
  assert.equal((await getState(idle)).phase, 'end');
  assert.equal(await idle.locator('#endCount').count(), 0);
  await restore(idle, quiet);
  await idle.waitForFunction(
    () => JSON.parse(localStorage.getItem('rv.jurassic.v1'))?.current !== 0,
    null,
    { timeout: 6000 },
  );
  console.log('PASS auto end after 3 s countdown, hold to keep the turn');

  // Landing on the supply shop opens its own screen; vehicles are sold there.
  const shopper = game();
  shopper.player.pos = 25;
  shopper.s.phase = 'end';
  await restore(idle, shopper);
  await idle.locator('#modalTitle', { hasText: '探险补给店' }).waitFor();
  assert.equal(await idle.locator('.store-card.ride').count(), 2);
  await idle.locator('[data-act="vehicle:1"]').click();
  assert.match(await idle.locator('.store-card.ride').first().innerText(), /已拥有/);
  assert.equal((await getState(idle)).players[0].vehicle, 1);
  console.log('PASS supply shop opens on landing and sells vehicles');

  // A park-wide event is announced once with its art and stays by the round counter.
  // Hold the six-second event notice while Playwright waits for its opening animation.
  // The auto-end and supply-shop checks above intentionally use the wall clock.
  frozenPage = idle;
  await idle.clock.install({ time: epoch });
  await idle.clock.pauseAt(new Date(epoch.getTime() + 500));
  const shower = game();
  shower.s.round = 4;
  shower.parkEvent(0);
  shower.drawPending();
  await restore(idle, shower);
  await idle.clock.fastForward(675);
  await idle.locator('#parkEventCard').waitFor();
  assert.match(await idle.locator('#parkEventCard').innerText(), /园区突发事件[\s\S]*流星雨之夜/);
  assert.equal(await idle.locator('#parkEventCard img').count(), 1);
  assert.match(await idle.locator('#roundInfo').innerText(), /流星雨之夜/);
  await idle.locator('#parkEventCard').click();
  assert.ok(await idle.locator('#parkEventCard').isHidden());
  assert.ok(['reveal', 'intercept'].includes((await getState(idle)).phase));
  assert.deepEqual(errors, []);
  assert.deepEqual(network, []);
  console.log('PASS park event announcement and meteor-shower card draw');
}
try {
  await verifyBrowser();
} finally {
  await browser.close();
}
