import test from 'node:test';
import assert from 'node:assert/strict';
import { ParkGame, BALANCE } from '../jurassic/game.js';
import { RULES } from '../dist/rules-config.js';
import { ORDER, PLACES } from '../jurassic/park.js';
import { BADGES, BADGE_VALUES as V, progress, friendsMade, rebate } from '../jurassic/badges.js';
import { TRAILS } from '../jurassic/expeditions.js';
import { fieldBook } from '../jurassic/fieldbook.js';
import { stockOf } from '../jurassic/visitors.js';
import { chooseProject } from '../jurassic/strategy.js';
const own = (g, id, player = 0, level = 0) =>
  (g.s.ownership[id] = { player, level, mortgaged: false, buildingType: 'residence' });
const start = (c, ...more) =>
  ParkGame.start({
    characters: [c, c === 'dog' ? 'frog' : 'dog', ...more],
    seed: 863,
    humans: [true, false],
  });
function ready(c, ...more) {
  const g = start(c, ...more);
  own(g, 6);
  g.player.affinity[1] = 3;
  return g;
}
const reload = (g) => ParkGame.load(structuredClone(g.s));
const book = fieldBook({});
test('九人徽章均需地契和称号，休养不颁发，回合中读档及第二次出发结算不会重复发放', () => {
  assert.deepEqual(Object.keys(BADGES).sort(), [...ORDER].sort());
  for (const c of ORDER) {
    let g = start(c);
    const inspect = () => {
      const saved = JSON.stringify(g.s);
      const result = book.badge(g, g.player);
      assert.equal(JSON.stringify(g.s), saved);
      return result;
    };
    assert.match(inspect(), /○ 拥有地产/);
    g.player.affinity[0] = 3;
    assert.deepEqual(progress(g, g.player), { plots: 0, friends: 1, ready: false });
    own(g, 6);
    g.player.affinity[0] = 2;
    assert.equal(progress(g, g.player).ready, false);
    g.player.affinity[0] = 3;
    assert.match(inspect(), /下次出发自动升级/);
    g.player.skip = 1;
    assert.ok(g.roll());
    assert.equal(g.s.phase, 'end');
    assert.equal(g.player.badgeRound, 0);
    g.s.phase = 'roll';
    g.s.round = 3;
    assert.ok(g.roll());
    assert.equal(g.s.cue.kind, 'badge');
    assert.ok(g.s.cue.caption.includes(BADGES[c].name));
    assert.equal(g.s.phase, 'departure');
    assert.equal(g.player.badgeRound, 3);
    assert.match(inspect(), /第 3 轮获章/);
    g = reload(g);
    const cueId = g.s.cue.id;
    assert.ok(g.roll());
    assert.equal(g.s.phase, 'moving');
    assert.equal(g.s.cue.id, cueId);
    assert.equal(g.player.departures, 1);
    assert.equal(g.player.badgeUses, 0);
    assert.equal(g.s.parkFeed.filter((m) => m.text.includes('园长徽章')).length, 1);
  }
});
test('兼容无徽章的旧存档，拒绝伪造的奖章和次数；变卖后保留已获奖励', () => {
  const old = start('whale');
  delete old.player.badgeRound;
  delete old.player.badgeUses;
  assert.equal(reload(old).player.badgeRound, 0);
  for (const [badgeRound, badgeUses] of [
    [1, 0],
    [9, 0],
    [0, 2],
    [-1, 0],
    [null, 0],
    [0, 1.5],
    [0, null],
  ]) {
    Object.assign(old.player, { badgeRound, badgeUses });
    assert.equal(reload(old), null);
  }
  const g = ready('frog');
  g.roll();
  g.s.phase = 'end';
  assert.ok(g.sell(6));
  const next = reload(g);
  assert.equal(next.player.badgeRound, 1);
  assert.equal(progress(next, next.player).plots, 0);
  next.completeLap();
  assert.equal(next.player.badgeUses, 1);
});
test('奶蛙按称号种类收取巡演收入，仅佩戴区升温，已达上限时不会穿顶', () => {
  const g = ready('frog'),
    p = g.player;
  p.affinity = [12, 3, 0, 2];
  g.roll();
  assert.equal(friendsMade(p), 2);
  const cash = p.money;
  g.completeLap();
  assert.equal(p.money - cash, RULES.startIncome + 2 * V.fan);
  assert.ok(g.s.visitors.every((v) => v === 0));
  p.title = 1;
  const zone = TRAILS[1].group;
  g.s.visitors[zone] = 4;
  g.completeLap();
  assert.equal(g.s.visitors[zone], 5);
  assert.equal(p.stats.skillIncome, 4 * V.fan);
  assert.equal(p.badgeUses, 2);
});
test('满点滑翔仅在过圈奖励骰满点时发风羽，保留原始现金奖励及点数上限', () => {
  const g = ready('penguin');
  g.roll();
  g.s.rolledBy = 0;
  for (const [dice, count] of [
    [[5], 0],
    [[2, 4], 1],
    [[6, 6], 2],
  ]) {
    g.s.dice = dice;
    const cash = g.player.money;
    g.completeLap();
    assert.equal(
      g.s.cue.face,
      Math.min(
        dice.reduce((a, b) => a + b),
        6,
      ),
    );
    assert.equal(g.player.relics[1], count);
    assert.equal(g.player.badgeUses, count);
    assert.equal(
      g.player.money - cash,
      RULES.startIncome +
        Math.min(
          dice.reduce((a, b) => a + b),
          6,
        ) *
          BALANCE.penguinUnit,
    );
  }
});
test('大肥鱼分享午餐按点券上限发放，退出玩家不参与，四至五位来宾平摊三份饭钱', () => {
  for (const n of [2, 3, 4, 5, 6]) {
    const g = ready('whale', ...ORDER.slice(3, n + 1));
    g.roll();
    assert.equal(g.s.players.length, n);
    g.s.players[1].tickets = RULES.couponCap - 1;
    g.completeLap();
    const unit = Math.round(Math.max(BALANCE.riceFloor, g.minimumRent()) * BALANCE.riceBoost);
    assert.equal(g.s.rice.rate, Math.floor((unit * Math.min(n - 1, 3)) / (n - 1)));
    assert.equal(g.s.rice.payers.length, n - 1);
    assert.equal(g.player.tickets, 60 + RULES.startCoupons + V.feast);
    assert.equal(g.s.players[1].tickets, RULES.couponCap);
    while (g.s.phase === 'rice') g.nextRice();
    assert.equal(g.player.badgeUses, 1);
    if (n > 2) {
      const visitor = g.s.players[1];
      visitor.alive = false;
      visitor.tickets = 0;
      g.completeLap();
      assert.equal(visitor.tickets, 0);
      assert.equal(g.s.rice.payers.includes(visitor.id), false);
    }
  }
});
test('刀盾狗的有偿巡护归实际出手者，放弃截牌与不合法操作不计', () => {
  const g = ready('dog');
  g.roll();
  const dog = g.player,
    cash = dog.money;
  dog.blade = dog.guard = 2;
  g.s.current = 1;
  g.drawCard('fate', 0);
  g.intercept(false);
  assert.equal(dog.money, cash);
  g.drawCard('fate', 0);
  assert.ok(g.intercept(true));
  assert.equal(dog.money, cash + V.patrol);
  assert.ok(g.reveal());
  assert.ok(g.effect('guard'));
  assert.equal(dog.money, cash + 2 * V.patrol);
  assert.equal(g.s.current, 1);
  assert.equal(g.s.players[1].badgeUses, 0);
  g.s.current = 0;
  own(g, 1, 1);
  g.collectProperty(1);
  const half = Math.ceil(g.s.invoice.raw / 2);
  assert.ok(g.payRent(false, true));
  assert.equal(dog.money, cash + 3 * V.patrol - half);
  assert.equal(g.s.players[1].money, 4800 + half);
  assert.equal(g.payRent(false, true), false);
  assert.equal(dog.badgeUses, 3);
});

test('奶鼠只对付清的原价地契、招商及折后建设返款，买地或加盖失败不获利', () => {
  const g = ready('naishu');
  g.roll();
  const p = g.player;
  const id = (p.pos = 1);
  g.s.phase = 'buy';
  p.money = PLACES[id].price - 1;
  assert.equal(g.buy(true), false);
  assert.equal(p.badgeUses, 0);
  p.money = 4800;
  assert.ok(g.buy(true));
  assert.equal(p.money, 4800 - PLACES[id].price + V.limit);
  assert.equal(p.badgeUses, 1);
  p.affinity[0] = 12;
  p.title = 0;
  const before = p.money;
  const price = g.buildPrice(PLACES[id]);
  const net = price - Math.round(price * V.rebate);
  assert.ok(g.upgrade(id));
  assert.equal(before - p.money, net);
  assert.equal(g.upgrade(id), false);
  assert.equal(p.badgeUses, 2);
  p.buildsUsed = 0;
  p.permits = [11];
  p.buildSite = null;
  const quote = g.investmentQuote(PLACES[13], 0);
  const previous = p.money;
  assert.ok(g.sign(13));
  assert.equal(g.rent(13, 0, null, 1), quote.tariff);
  assert.equal(p.money, previous - PLACES[13].price + rebate(p, PLACES[13].price));
  assert.equal(g.sign(13), false);
  assert.equal(p.badgeUses, 3);
  assert.equal(p.stats.skillIncome, V.limit + rebate(p, price) + rebate(p, PLACES[13].price));
});
test('电脑按返款后的净支出留存资金，但无法用尚未到手的返款付建设费', () => {
  const g = ready('naishu');
  g.roll();
  const p = g.player;
  p.pos = p.buildSite = 6;
  g.s.phase = 'end';
  const price = g.buildPrice(PLACES[6]);
  const budget = { buy: 0, build: 500 };
  p.money = price - 1;
  assert.equal(chooseProject(g, { buy: 0, build: 0 }), null);
  p.money = price + 500 - rebate(p, price);
  assert.equal(chooseProject(g, budget).tile.id, 6);
  p.money--;
  assert.equal(chooseProject(g, budget), null);
});
test('奶茶每三次出发开一次茶会，按本次引客后的客流领茶钱，二次结算不重复', () => {
  for (const n of [0, 1, 2, 3, 4, 5]) {
    let g = ready('naicha');
    g.player.pos = 43;
    const group = PLACES[43].group;
    g.s.visitors[group] = 4;
    g.player.departures = n;
    assert.ok(g.roll());
    const expected = (n + 1) % 3 === 0;
    assert.equal(g.s.visitors[group], expected ? 5 : 4);
    assert.equal(g.player.badgeUses, Number(expected));
    assert.equal(g.player.money, 4800 + (expected ? 200 + 5 * V.tea : 0));
    g = reload(g);
    assert.ok(g.roll());
    assert.equal(g.player.badgeUses, Number(expected));
  }
});
test('奶蛋七次出发免费扩建，十四次另获琥珀，使用时仍需背包有空位', () => {
  for (const n of [6, 7, 13, 14, 28]) {
    const g = ready('naidan'),
      p = g.player;
    p.departures = n - 1;
    p.cards = Array(RULES.handLimit).fill('recover');
    assert.ok(g.roll());
    assert.equal(g.s.ownership[6].level, Number(n % 7 === 0));
    assert.equal(p.badgeUses, Number(n % 14 === 0));
    assert.equal(p.relics[0], p.badgeUses);
    g.s.phase = 'roll';
    assert.equal(g.useRelic(0), false);
    p.cards.pop();
    if (n % 14 === 0) {
      assert.equal(g.useRelic(0), true);
      assert.equal(p.cards.at(-1), 'build');
    }
  }
});
test('奶虫在足迹站传粉，奶狗寻宝获得当地赠股，倒退和同圈重走不重复发奖', () => {
  for (const [c, stop] of [
    ['naigou', 'relic'],
    ['naichong', 'track'],
  ]) {
    const g = ready(c),
      p = g.player;
    g.roll();
    let count = 0;
    for (const [i, { group }] of TRAILS.entries()) {
      const dest = PLACES.find((t) => t.trail === i && t.stop === stop);
      const origin = PLACES.find((t) => t.next.includes(dest.id));
      const stock = stockOf(group);
      const before = p.money;
      const pass = (from, reverse = false) => {
        p.pos = from;
        p.reverse = reverse;
        Object.assign(g.s, { phase: 'moving', remaining: 1, moveSteps: 0, moveTotal: 1, dice: [1] });
        if (reverse) p.history = [dest.id];
        assert.ok(g.step(dest.id));
      };
      pass(dest.next[0], true);
      assert.equal(p.badgeUses, count);
      pass(origin.id);
      pass(origin.id);
      assert.equal(p.badgeUses, ++count);
      if (c === 'naigou') {
        assert.equal(p.relics[i], 1);
        assert.equal(p.stocks[stock], 1);
        assert.equal(g.s.market[stock].orders, 0);
        assert.equal(p.stockBook[stock].cost, 0);
      } else {
        assert.equal(p.money - before, V.pollen);
        assert.equal(g.s.visitors[group], 1);
      }
    }
    assert.equal(reload(g).player.badgeUses, 4);
  }
});
