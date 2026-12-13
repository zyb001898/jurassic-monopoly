import test from 'node:test';
import assert from 'node:assert/strict';
import { ParkGame } from '../jurassic/game.js';
import {
  autoPath,
  autoEncounter,
  autoPrep,
  AI_BUDGET,
  chooseProject,
  develop,
  marketOrder,
  invest,
} from '../jurassic/strategy.js';
import { TILES, money } from '../jurassic/park.js';
import { ENTRIES } from '../jurassic/expeditions.js';
import { stockOf } from '../jurassic/visitors.js';

const budget = AI_BUDGET.normal;
const make = (actor = 'penguin') => ParkGame.start({ humans: [], characters: [actor, 'dog'], seed: 789 });
const own = (g, id, level = 1, player = 0) => {
  g.s.ownership[id] = { level, player, buildingType: 'residence', mortgaged: false };
};
test('看见高租选择入岛，遭遇围栏会改变预期落点，迅猛龙能跳过围栏', () => {
  const g = make(),
    p = g.player;
  p.pos = 11;
  g.s.phase = 'branch';
  g.s.remaining = 3;
  g.rng = () => 0.98;
  own(g, 14, 5, 1);
  const entry = ENTRIES.get(11).id;
  assert.equal(autoPath(g, budget), entry);
  g.s.blocks[12] = 1;
  assert.equal(autoPath(g, budget), 12);
  p.scouting = true;
  assert.equal(autoPath(g, budget), entry);
  p.flying = true;
  assert.equal(autoPath(g, budget), 12);
  p.flying = false;
  p.sites.push(entry);
  assert.equal(autoPath(g, budget), 12);
});
test('支线遇险前留足现金，面对对手扎堆的区域会优先照料，自己有地则开放导览', () => {
  const g = make(),
    p = g.player;
  p.pos = 44;
  g.s.phase = 'branch';
  g.s.remaining = 3;
  p.money = 100;
  g.rng = () => 0;
  assert.equal(autoPath(g, budget), 45);
  p.money = 1000;
  assert.equal(autoPath(g, budget), 46);
  p.pos = 48;
  g.s.phase = 'encounter';
  own(g, 12, 3, 1);
  assert.equal(autoEncounter(g), 'care');
  g.s.ownership[12].player = 0;
  assert.equal(autoEncounter(g), 'tour');
});
test('电脑把折扣、地价、联营和保留现金计入同一次扩建选择', () => {
  const g = make(),
    p = g.player;
  g.s.phase = 'end';
  p.pos = 16;
  p.permits = [11];
  own(g, 12, 0, 1);
  own(g, 13, 2);
  own(g, 14, 1, 1);
  p.title = 0;
  p.affinity[0] = 3;
  const cost = g.buildPrice(TILES[13]);
  p.money = cost + budget.build - 1;
  assert.equal(chooseProject(g, budget), null);
  p.money++;
  const before = structuredClone(g.s);
  const choice = chooseProject(g, budget);
  assert.equal(choice.tile.id, 13);
  assert.equal(choice.price, cost);
  assert.deepEqual(g.s, before);
  assert.ok(develop(g, budget));
  assert.equal(p.money, budget.build);
  assert.equal(g.s.ownership[13].level, 3);
  assert.equal(develop(g, budget), false);
});
test('买盘与客流共同影响电脑持仓，地质馆实际折扣记入记录，休市和贷款到期会改变计划', () => {
  const g = make(),
    p = g.player;
  const i = stockOf(5);
  const m = g.s.market[i];
  g.s.visitors[5] = 4;
  m.orders = 7;
  assert.equal(marketOrder(g, budget, true), null);
  assert.equal(marketOrder(g, budget).i, i);
  p.broker = true;
  p.brokerTurns = 1;
  const cash = p.money;
  assert.ok(invest(g, budget));
  assert.equal(p.stockTrades[0].price, 72);
  assert.equal(p.money, cash - 2 * 72);
  assert.equal(m.price, 80);
  assert.equal(m.orders, 9);
  assert.ok(g.s.logs[0].text.endsWith(money(72)));
  assert.ok(!invest(g, budget));
  g.s.round = 7;
  assert.equal(marketOrder(g, budget, true), null);
  p.aiTradeDone = false;
  assert.equal(marketOrder(g, budget), null);
  g.s.round = 8;
  p.money = 1400;
  p.loans = [{ principal: 1000, until: 9, rate: 0.06 }];
  const order = marketOrder(g, budget);
  assert.equal(order.qty, -2);
  assert.equal(order.reason, '预留经营现金');
  assert.ok(invest(g, budget));
  assert.equal(p.stocks[i], 0);
  assert.equal(m.orders, 7);
});
test('电脑因抛盘卖出时不会透支，也不把赠股当作新的买盘', () => {
  const g = make(),
    p = g.player;
  p.stocks[1] = 5;
  g.s.market[1].orders = -12;
  const before = structuredClone(g.s);
  const order = marketOrder(g, budget);
  assert.equal(order.i, 1);
  assert.equal(order.qty, -2);
  assert.deepEqual(g.s, before);
  assert.ok(invest(g, budget));
  assert.equal(g.s.market[1].orders, -14);
  assert.equal(p.stocks[1], 3);
});
test('可用的琥珀换成加盖卡并引流，抵押地保持原样，已准备乘风时保留免租卡', () => {
  const g = make(),
    p = g.player;
  p.relics[0] = 1;
  own(g, 1, 1, 1);
  own(g, 4, 1);
  g.s.ownership[4].mortgaged = true;
  p.affinity[1] = 3;
  autoPrep(g);
  assert.equal(p.flyWith, 'wind');
  assert.equal(p.shield, false);
  assert.equal(p.relics[0], 1);
  assert.equal(g.s.ownership[4].level, 1);
  assert.ok(g.fly(''));
  p.flights = 1;
  g.s.ownership[4].mortgaged = false;
  p.cards.push('ward');
  autoPrep(g);
  assert.equal(p.shield, true);
  assert.equal(p.eventWard, true);
  assert.equal(p.relics[0], 0);
  assert.equal(g.s.ownership[4].level, 2);
  assert.equal(g.s.visitors[0], 2);
  assert.equal(p.buildsUsed, 0);
  assert.equal(p.cards.includes('build'), false);
});
