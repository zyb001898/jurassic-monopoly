import test from 'node:test';
import assert from 'node:assert/strict';
import { RULES } from '../dist/rules-config.js';
import { ParkGame } from '../jurassic/game.js';
import { MAX_AFFINITY } from '../jurassic/expeditions.js';
import { prizeDetail } from '../jurassic/excavation.js';

const game = (ai = false) => ParkGame.start({ characters: ['frog', 'dog'], humans: [!ai, ai], seed: 921 });
const reload = (g) => ParkGame.load(JSON.parse(JSON.stringify(g.s)));

// Walk onto the museum. Only the three percentile rolls are scripted.
function arrive(rolls, ai = false) {
  const g = game(ai);
  g.player.pos = 32;
  Object.assign(g.s, { phase: 'moving', dice: [1], remaining: 1, moveTotal: 1, moveSteps: 0 });
  assert.ok(g.step());
  assert.equal(g.s.excavation, null);
  let draws = 0;
  g.int = (n) => {
    assert.equal(n, 100);
    return rolls[draws++];
  };
  assert.ok(g.step());
  delete g.int;
  assert.equal(draws, 3);
  assert.equal(g.s.phase, 'excavation');
  return g;
}

function reject(g, ...choices) {
  const before = structuredClone(g.s);
  for (const choice of choices) {
    assert.equal(g.dig(choice), false);
    assert.deepEqual(g.s, before);
  }
}

test('地质馆三块岩石独立抽取，六种奖励区间的首尾均归入正确奖项', () => {
  for (const [rolls, expected] of [
    [[0, 24, 25], ['stone', 'stone', 'plant']],
    [[49, 50, 69], ['plant', 'tooth', 'tooth']],
    [[70, 84, 85], ['amber', 'amber', 'egg']],
    [[94, 95, 99], ['egg', 'skull', 'skull']],
  ]) assert.deepEqual(arrive(rolls).s.excavation.rocks, expected);
});

test('三选一，矿石、植物、恐龙蛋只发一次现金，交接和非法操作不改变状态', () => {
  const g = arrive([0, 25, 85]);
  const cash = g.player.money;
  reject(g, -1, 3, 1.5, '1', null, 'done', 'sell', 'donate');
  g.s.handoff = { playerId: g.player.id };
  reject(g, 0);
  g.s.handoff = null;
  for (const [i, amount] of [200, 350, 800].entries()) {
    const turn = reload(g);
    assert.ok(turn.dig(i));
    assert.equal(turn.player.money, cash);
    reject(turn, 0, 1, 2, 'sell', 'donate');
    assert.ok(turn.dig('done'));
    assert.equal(turn.player.money, cash + amount);
    assert.equal(turn.s.phase, 'end');
    assert.equal(turn.s.excavation, null);
    reject(reload(turn), 'done', 0);
  }
});

test('琥珀开石前后读档都不重抽，赠两股不计买盘、不增加持仓成本', () => {
  const g = arrive([0, 70, 95]);
  const unopened = reload(g);
  assert.deepEqual(unopened.s.excavation, g.s.excavation);
  assert.equal(unopened.s.seed, g.s.seed);
  assert.ok(unopened.dig(1));
  const opened = reload(unopened);
  assert.deepEqual(opened.s.excavation, unopened.s.excavation);
  assert.equal(opened.s.seed, unopened.s.seed);
  const i = opened.s.excavation.stock;
  assert.ok(Number.isInteger(i) && opened.s.market[i]);
  assert.ok(prizeDetail(opened).includes(opened.s.market[i].name));
  assert.ok(opened.dig('done'));
  assert.deepEqual(opened.player.stocks, g.player.stocks.map((n, k) => n + (k === i ? 2 : 0)));
  assert.equal(opened.player.stockBook[i].cost, 0);
  assert.equal(opened.s.market[i].orders, 0);
  reject(reload(opened), 'done');
});

test('牙齿抽一张允许的卡，满手牌时只补偿现金', () => {
  const g = arrive([50, 0, 0]);
  assert.ok(g.dig(0));
  const full = reload(g), cash = g.player.money, count = g.player.cards.length;
  assert.ok(g.dig('done'));
  assert.equal(g.player.cards.length, count + 1);
  assert.ok(g.s.mode.allowedCards.includes(g.player.cards.at(-1)));
  assert.equal(g.player.money, cash);
  full.player.cards = Array(RULES.handLimit).fill('dice');
  assert.ok(full.dig('done'));
  assert.equal(full.player.cards.length, RULES.handLimit);
  assert.equal(full.player.money, cash + RULES.cardOverflowCash);
});

test('头骨捐赠加四点霸王龙亲和，封顶后只能出售，两个选项互斥', () => {
  const g = arrive([0, 0, 99]);
  assert.ok(g.dig(2));
  reject(g, 'done', 0);
  for (const start of [0, MAX_AFFINITY - 1, MAX_AFFINITY]) {
    g.player.affinity[2] = start;
    const turn = reload(g);
    if (start === MAX_AFFINITY) reject(turn, 'donate');
    else {
      assert.ok(turn.dig('donate'));
      assert.equal(turn.player.affinity[2], Math.min(start + 4, MAX_AFFINITY));
      assert.equal(turn.player.title, 2);
      assert.equal(turn.player.money, g.player.money);
      reject(reload(turn), 'sell', 'donate');
    }
    const sale = reload(g);
    assert.ok(sale.dig('sell'));
    assert.equal(sale.player.money, g.player.money + 1500);
    assert.equal(sale.player.affinity[2], start);
    reject(sale, 'donate', 'sell');
  }
});

test('读档拒绝错位的奖励、伪造的岩石和无效股票编号', () => {
  const g = arrive([0, 70, 99]);
  assert.ok(g.dig(1));
  for (const bad of [{ rocks: ['stone'] }, { rocks: ['fake', 'amber', 'egg'] },
    { rock: 3 }, { prize: 'skull', stock: null }, { stock: -1 }, { stock: g.s.market.length }]) {
    const s = structuredClone(g.s);
    Object.assign(s.excavation, bad);
    assert.equal(ParkGame.load(s), null);
  }
});

test('电脑分两步勘探，现金充足且能升阶才捐赠，其他奖励直接领取', () => {
  for (const [roll, cash, score, gain, points] of [
    [95, 4800, 0, 0, 4], [95, 100, 0, 1500, 0], [95, 4800, 7, 1500, 0], [85, 4800, 0, 800, 0],
  ]) {
    const g = arrive([0, 25, roll], true);
    g.player.money = cash;
    g.player.affinity[2] = score;
    g.int = (n) => { assert.equal(n, 3); return 2; };
    assert.ok(g.aiMove());
    assert.equal(g.s.excavation.rock, 2);
    const turn = reload(g);
    assert.ok(turn.aiMove());
    assert.equal(turn.s.phase, 'end');
    assert.equal(turn.player.money, cash + gain);
    assert.equal(turn.player.affinity[2], score + points);
  }
});

test('旧档清除所有席位的地质馆折扣，新旧两局买入再卖出均无套利', () => {
  const old = game().s;
  delete old.excavation;
  delete old.affinityVersion;
  for (const p of old.players) Object.assign(p, { broker: true, brokerTurns: 2 });
  const fresh = arrive([0, 25, 85]);
  assert.equal(fresh.trade(0, 5), false);
  assert.ok(fresh.dig(0) && fresh.dig('done'));
  for (const g of [ParkGame.load(old), fresh]) {
    assert.equal(g.s.excavation, null);
    for (const p of g.s.players) assert.ok(!('broker' in p) && !('brokerTurns' in p));
    const cash = g.player.money, price = g.s.market[0].price;
    assert.ok(g.trade(0, 5));
    assert.equal(g.player.money, cash - 5 * price);
    assert.equal(g.player.stockTrades[0].price, price);
    assert.ok(g.trade(0, -5));
    assert.equal(g.player.money, cash);
    assert.equal(g.s.market[0].orders, 0);
  }
});
