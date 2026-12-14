import test from 'node:test';
import assert from 'node:assert/strict';
import { ParkGame, BALANCE, LOAN_TERMS, LOAN_LIMIT, loanDue, loanPayoff, goalFloor } from '../jurassic/game.js';
import { EVENTS, ORDER, TILES, PARK_EVENTS } from '../jurassic/park.js';
import { RULES } from '../dist/rules-config.js';
import { showDice, stepDelay } from '../jurassic/dice.js';
import { existsSync } from 'node:fs';

const make = (characters = ['frog', 'whale', 'dog', 'penguin']) =>
  ParkGame.start({ characters, humans: [], seed: 187, rounds: 30 });
const clone = (g) => ParkGame.load(JSON.parse(JSON.stringify(g.s)));
const own = (g, id, owner = 1) =>
  (g.s.ownership[id] = { player: owner, level: 0, buildingType: 'residence', mortgaged: false });
test('36 格和 24 张地契；过圈先得笑，再按第一颗骰子开双店账单', () => {
  const g = make();
  assert.equal(TILES.length, 36);
  assert.equal(TILES.filter((t) => t.kind === 'property').length, 24);
  own(g, 5);
  own(g, 21);
  g.player.pos = 35;
  g.player.laugh = 1;
  g.player.forced = 6;
  while (g.s.phase !== 'moving') g.roll();
  while (g.s.phase === 'moving') g.step();
  assert.equal(g.s.phase, 'rent');
  assert.equal(g.s.invoice.raw, 1200);
  assert.equal(g.player.laugh, 2);
  const restored = clone(g);
  restored.payRent(true);
  assert.equal(restored.player.laugh, 1);
  assert.equal(restored.player.money, 5200);
  assert.equal(restored.s.players[1].rentReceived, 0);
  assert.equal(restored.payRent(true), false);
  g.s.dice = [3, 6];
  assert.equal(g.rent(5), 600);
  g.s.ownership[21].player = 2;
  assert.equal(g.rent(5), 300);
  g.payRent();
  assert.equal(g.s.players[1].rentReceived, 1200);
});
test('索道与反向跨线；咕咕嘎嘎按本回合移动骰之和领奖、封顶 6 点，读档可复现', () => {
  const g = make(['penguin', 'whale']);
  g.player.pos = 9;
  g.land();
  g.cable(true);
  assert.equal(g.player.pos, 27);
  assert.equal(g.player.laps, 0);
  assert.equal(g.s.phase, 'end');
  g.player.pos = 0;
  g.player.reverse = true;
  g.s.phase = 'moving';
  g.s.remaining = 1;
  g.step();
  g.player.reverse = false;
  g.s.remaining = 1;
  g.step();
  assert.equal(g.player.laps, 0);
  assert.equal(BALANCE.penguinUnit, 200);
  assert.equal(BALANCE.penguinCap, 6);
  g.s.rolledBy = g.player.id;
  for (const [dice, pts] of [[[1], 1], [[6], 6], [[3, 2], 5], [[4, 5, 6], 6]]) {
    g.s.dice = dice;
    const before = g.player.money;
    g.completeLap();
    assert.equal(g.player.money - before, 400 + pts * BALANCE.penguinUnit);
    assert.equal(g.player.pos, 0);
  }
  // 别人留下的骰子、或卡牌直达起点，都另掷一枚独立奖励骰。
  for (const teleport of [false, true]) {
    g.s.rolledBy = teleport ? g.player.id : 1;
    g.s.dice = [6, 6, 6];
    const before = g.player.money;
    g.completeLap({ teleport });
    const bonus = g.player.money - before - 400;
    assert.ok(bonus >= 200 && bonus <= 1200 && bonus % 200 === 0, String(bonus));
  }
  g.s.rolledBy = null;
  const a = clone(g),
    b = clone(g);
  a.completeLap();
  b.completeLap();
  assert.deepEqual(a.s, b.s);
});
test('募米：有实收按单价、整圈零实收按 1.5 倍；价格锁定、欠债读档', () => {
  let g = make(['whale', 'naishu', 'frog', 'dog']);
  const s = g.s;
  own(g, 5, 0);
  own(g, 21, 0);
  assert.equal(g.minimumRent(), 200);
  s.players[0].skip = 1;
  assert.equal(g.minimumRent(), 100);
  s.players[0].skip = 0;
  g.player.rentReceived = 1;
  g.completeLap();
  assert.equal(s.rice.rate, 200);
  assert.equal(g.player.rentReceived, 0);
  s.rice = null;
  s.players[0].skip = 1;
  assert.equal(g.minimumRent(), 100);
  s.players[0].skip = 0;
  g.completeLap();
  assert.equal(s.rice.rate, 300);
  const before = g.player.money;
  s.players[1].money = 3;
  g.nextRice();
  assert.equal(s.debt.amount, 300);
  assert.equal(s.current, 1);
  g = clone(g);
  g.player.money = 600;
  g.settle();
  assert.equal(g.s.current, 0);
  delete g.s.ownership[21];
  while (g.s.phase === 'rice') g.nextRice();
  assert.equal(g.player.money - before, 900);
  assert.equal(g.player.rentReceived, 0);
  assert.equal(g.s.phase, 'moving');
  assert.equal(g.s.players[2].money, 4500);
});
test('未知卡只转手一次；举盾、罚款与破产都归最终持有人', () => {
  let g = make(['frog', 'dog', 'dog', 'whale']);
  for (const p of g.s.players.slice(1, 3)) {
    p.blade = 1;
    p.guard = 1;
  }
  g.drawCard('fate', 0);
  assert.equal(g.actor.id, 1);
  g.intercept(true);
  assert.equal(g.actor.id, 1);
  assert.equal(g.s.players[2].blade, 1);
  g = clone(g);
  g.reveal();
  g.effect('guard');
  assert.equal(g.s.players[1].guard, 0);
  assert.equal(g.s.players[1].money, 4800);
  assert.equal(g.s.current, 0);
  g.drawCard('fate', 0);
  g.intercept(true);
  g.reveal();
  g.s.players[2].money = 10;
  g.effect();
  assert.equal(g.s.current, 2);
  g.bankrupt();
  assert.equal(g.s.current, 0);
  assert.equal(g.s.phase, 'end');
  assert.equal(g.s.players[2].alive, false);
});
test('餐饮最多扩建三级；咖啡馆固定收费；卖掉一店即恢复单价', () => {
  const g = make(['naidan', 'frog']);
  own(g, 5, 0);
  own(g, 21, 0);
  g.player.pos = 5;
  g.player.departures = 6;
  g.roll();
  assert.equal(g.s.ownership[5].level, 1);
  g.s.ownership[5].level = 3;
  g.s.ownership[21].level = 3;
  assert.equal(g.cardTargets('build').filter((t) => TILES[t.id].meal).length, 0);
  g.s.phase = 'end';
  g.player.buildSite = 5;
  assert.equal(g.upgrade(5), false);
  assert.equal(g.rent(21, 0), 600);
  assert.equal(g.s.visitors[TILES[5].group], 2, '奶蛋加盖也引来游客');
  assert.equal(g.rent(5, 0, g.player, 6), 1320);
  g.sell(21);
  assert.equal(g.rent(5, 0, g.player, 6), 660, '双店加倍取消，客流加成保留');
  g.s.visitors[TILES[5].group] = 0;
  assert.equal(g.rent(5, 0, g.player, 6), 600);
  assert.equal(g.rent(5, 2, g.player, 6), 1200);
});
test('途经自家地可升级一次，地质馆勘探后按市价买股，休市日分红', () => {
  const g = make(['frog', 'whale']);
  own(g, 2, 0);
  g.player.pos = 1;
  g.player.forced = 3;
  while (g.s.phase !== 'moving') g.roll();
  while (g.s.phase === 'moving') g.step();
  assert.equal(g.player.pos, 4);
  while (g.s.phase !== 'end') g.aiMove();
  assert.ok(g.upgradeSites().includes(2));
  const before = g.player.money;
  assert.ok(g.upgrade(2));
  assert.equal(g.s.ownership[2].level, 1);
  assert.ok(g.player.money < before);
  assert.deepEqual(g.upgradeSites(), []);
  assert.ok(g.s.market[0].news, '河谷片区建设推高河谷园艺');
  g.end();
  assert.deepEqual(g.s.players[0].passedOwn, []);
  const p = g.player;
  p.pos = 32;
  p.forced = 1;
  while (g.s.phase !== 'moving') g.roll();
  while (g.s.phase === 'moving') g.step();
  assert.equal(g.s.phase, 'excavation');
  assert.equal(g.s.excavation.rocks.length, 3);
  assert.ok(g.aiMove());
  assert.ok(g.s.excavation.prize);
  assert.ok(g.aiMove());
  assert.equal(g.s.phase, 'end');
  assert.equal(g.s.excavation, null);
  const price = g.s.market[1].price,
    shares = p.stocks[1],
    cash = p.money;
  assert.ok(g.trade(1, 5));
  assert.equal(cash - p.money, 5 * price);
  assert.equal(p.stocks[1], shares + 5);
  assert.equal(g.s.market[1].price, price);
  assert.ok(g.end());
  g.s.round = 7;
  const held = p.money;
  g.marketTick();
  const dividend = p.stocks.reduce((sum, n, i) => sum + n * Math.floor(g.s.market[i].price * 0.06), 0);
  assert.equal(p.money - held, dividend, '休市日按更新后的股价发放分红');
});
for (const count of [2, 4, 6])
  test(count + ' 席纯电脑局走到最终排名', () => {
    for (let n = 0; n < 3; n++) {
      const g = make(Array.from({ length: count }, (_, i) => ORDER[(n * 2 + i) % ORDER.length]));
      let steps = 0;
      while (g.s.phase !== 'finished' && steps++ < 15000) {
        assert.ok(g.aiMove(), g.s.phase);
        assert.ok(g.s.players.every((p) => Number.isFinite(p.money) && p.money >= 0));
      }
      assert.equal(g.s.phase, 'finished');
      assert.equal(g.ranking().length, count);
    }
  });

test('旧存档在展览卡面恢复；入包、结束、下次使用仅影响一次股价', () => {
  const g = make(['frog', 'whale']);
  g.drawCard('chance', 3);
  g.reveal();
  const old = JSON.parse(JSON.stringify(g.s));
  old.players.forEach((p) => delete p.heldEvents);
  const restored = ParkGame.load(old),
    startPrice = restored.s.market[0].price;
  assert.ok(restored.keepEvent());
  assert.equal(restored.keepEvent(), false);
  assert.equal(restored.s.market[0].price, startPrice);
  assert.ok(restored.end());
  assert.equal(restored.playHeldEvent(0), false);
  restored.s.phase = 'end';
  restored.end();
  const next = clone(restored);
  assert.equal(next.s.phase, 'roll');
  assert.deepEqual(next.player.heldEvents, ['dinosaur-expo']);
  const beforeUse = next.s.market[0].price;
  assert.ok(next.playHeldEvent(0));
  assert.equal(next.s.phase, 'roll');
  assert.equal(next.s.market[0].price, beforeUse + 15);
  assert.equal(next.playHeldEvent(0), false);
  assert.deepEqual(clone(next).player.heldEvents, []);
});
test('刀盾狗把抢来的观光券收入自己背包，储存即时罚款被拒绝', () => {
  const g = make(['frog', 'dog']);
  g.s.players[1].blade = 1;
  g.drawCard('chance', 2);
  g.intercept(true);
  g.reveal();
  assert.ok(g.keepEvent());
  assert.equal(g.s.current, 0);
  assert.deepEqual(g.player.heldEvents, []);
  assert.deepEqual(g.s.players[1].heldEvents, ['cable-ticket']);
  g.end();
  g.s.phase = 'buy';
  assert.equal(g.playHeldEvent(0), false);
  g.s.phase = 'roll';
  assert.ok(g.playHeldEvent(0));
  assert.equal(g.player.pos, 27);
  assert.equal(g.s.phase, 'roll');
  g.drawCard('fate', 0);
  assert.equal(g.keepEvent(), false);
  g.reveal();
  assert.equal(g.keepEvent(), false);
  assert.equal(g.s.phase, 'cardEffect');
  assert.ok(g.effect());
  assert.equal(g.player.money, 4500);
});
test('经过银行后可在落地结算完毕时存取借还，额度、休息日和回合有效期生效', () => {
  const g = make(['frog', 'dog']);
  g.player.pos = 6;
  g.player.forced = 2;
  while (g.s.phase !== 'moving') g.roll();
  g.step();
  assert.equal(g.player.pos, 7);
  assert.equal(g.canBank(), false);
  g.step();
  g.step();
  assert.equal(g.s.phase, 'buy');
  g.buy(true);
  assert.ok(g.canBank());
  const before = g.player.money;
  for (const [op, n] of [
    ['deposit', 300],
    ['withdraw', 100],
  ])
    assert.ok(g.bank(op, n));
  assert.ok(g.bank('borrow', 600, 0));
  assert.equal(g.bank('repay', 200), false, '还款改为按笔提前还清');
  assert.equal(g.player.money, before + 400);
  assert.equal(g.player.deposit, 200);
  assert.equal(g.player.loans[0].until, g.s.round + LOAN_TERMS[0].rounds);
  assert.equal(g.player.loan, loanPayoff(g.player.loans[0], g.s.round));
  assert.equal(g.bank('borrow', LOAN_LIMIT - 599), false);
  assert.equal(g.bank('borrow', 100, 9), false, '没有这一档期限');
  g.s.phase = 'debt';
  assert.equal(g.bank('deposit', 1), false);
  assert.equal(g.repayLoan(0), false);
  assert.ok(g.bank('withdraw', 100));
  assert.ok(g.bank('borrow', 10, 2));
  g.s.phase = 'end';
  g.end();
  g.s.phase = 'end';
  g.end();
  assert.equal(g.canBank(), false);
  g.player.pos = 7;
  for (const round of [3, 10, 17]) {
    g.s.round = round;
    assert.equal(g.bank('borrow', 1), false);
    g.s.round++;
    assert.ok(g.canBank());
  }
});
test('电脑逐格记录，截牌前保密，旧存档可恢复，真人自动移动不计入', () => {
  const g = make(['frog', 'dog']);
  g.s.players[1].blade = 1;
  g.player.pos = 1;
  g.player.forced = 2;
  while (g.s.phase !== 'intercept') assert.ok(g.aiMove());
  const lines = g.s.aiHistory.flatMap((e) => e.lines);
  assert.ok(lines.some((l) => l.includes('第 1 步 · 蕨谷营地，还剩 1 步')));
  assert.ok(lines.some((l) => l.includes('第 2 步 · 巡护驿站，抵达落点')));
  assert.ok(lines.some((l) => l.includes('未揭晓')));
  const name = EVENTS.chance[g.s.draw.index].name;
  assert.ok(!lines.some((l) => l.includes(name)));
  g.aiMove();
  assert.equal(g.s.phase, 'reveal');
  assert.ok(!g.s.aiHistory.flatMap((e) => e.lines).some((l) => l.includes(name)));
  g.aiMove();
  assert.ok(g.s.aiHistory.at(-1).lines.some((l) => l.includes(name)));
  assert.equal(g.s.aiHistory.at(-1).seat, 1);
  const restored = clone(g);
  assert.deepEqual(restored.s.aiHistory, g.s.aiHistory);
  delete g.s.aiHistory;
  const old = clone(g);
  assert.deepEqual(old.s.aiHistory, []);
  old.s.players[0].human = true;
  old.s.phase = 'moving';
  old.s.remaining = 1;
  old.aiMove();
  assert.deepEqual(old.s.aiHistory, []);
});
test('多骰、反向与快慢速展示使用同一组已存点数', () => {
  const g = make(['frog', 'dog']);
  g.player.vehicle = 2;
  g.player.diceCount = 3;
  g.player.reverse = true;
  while (g.s.phase !== 'moving') g.roll();
  const snapshot = JSON.stringify(g.s);
  for (const fast of [false, true]) {
    const host = { style: { setProperty() {} }, hidden: true };
    const restored = ParkGame.load(JSON.parse(snapshot));
    showDice(host, restored.s.dice, '奶蛙', true, fast);
    assert.equal(restored.s.dice.length, 3);
    assert.equal(host.hidden, false);
    assert.ok(
      host.innerHTML.includes(
        restored.s.dice.join(' + ') + ' 点 · 倒退 ' + restored.s.remaining + ' 格',
      ),
    );
    assert.equal((host.innerHTML.match(/class="die-view"/g) || []).length, 3);
    assert.equal(JSON.stringify(restored.s), snapshot);
  }
  assert.ok(stepDelay(false, false) > stepDelay(false, true));
  assert.ok(stepDelay(false, false) > stepDelay(true, false));
});
test('36 个独立的地名与效果牌堆分别标注', () => {
  assert.equal(new Set(TILES.map((t) => t.name)).size, 36);
  assert.equal(TILES.filter((t) => t.kind === 'event').length, 4);
});

test('随机先手控制完整一轮，读档再来一局保留席位和难度', () => {
  const config = { characters: ORDER.slice(0, 4), humans: [false, true, true, false],
    rounds: 20, randomStart: true, difficulty: 'hard', seed: 187 };
  const g = ParkGame.start(config), first = g.s.current;
  assert.equal(first, ParkGame.start(config).s.current);
  assert.equal(g.s.firstPlayer, first);
  assert.deepEqual(g.s.handoff, config.humans[first] ? { playerId: first } : null);
  for (let i = 0; i < 4; i++) {
    g.s.handoff = null;
    g.s.phase = 'end';
    assert.ok(g.end());
    assert.equal(g.s.round, i === 3 ? 2 : 1);
  }
  const next = clone(g).rematch();
  assert.deepEqual(next.s.players.map((p) => p.human), config.humans);
  assert.deepEqual(next.s.players.map((p) => p.character), config.characters);
  assert.equal(next.s.maxRounds, 20);
  assert.equal(next.s.randomStart, true);
  assert.equal(next.s.difficulty, 'hard');
  assert.equal(next.s.round, 1);
  assert.ok(next.s.players.every((p) => p.money === 4800 && p.difficulty === 'hard'));
});
test('电脑难度实际改变购地决策，旧局按固定第一席复赛', () => {
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const g = ParkGame.start({ difficulty, humans: [] });
    g.player.pos = 1;
    g.player.money = TILES[1].price + 400;
    g.s.phase = 'buy';
    assert.ok(g.aiMove());
    assert.equal(g.s.ownership[1]?.player === 0, difficulty === 'hard');
  }
  const g = make();
  delete g.s.randomStart;
  delete g.s.difficulty;
  const newGame = clone(g).rematch();
  assert.equal(newGame.s.difficulty, 'normal');
  assert.equal(newGame.s.current, 0);
  assert.ok(newGame.s.players.every((p) => !p.human));
});

test('行情或当前决策损坏时返回大厅，完整旧档补齐走势', () => {
  const snapshot = () => structuredClone(make().s);
  for (const damage of [
    (s) => delete s.market,
    (s) => { s.market[1] = null; },
    (s) => { s.market[1].history = 'broken'; },
    (s) => { s.players[0] = null; },
    (s) => { s.phase = 'cardEffect'; s.draw = null; },
    (s) => { s.phase = 'auction'; s.auction = {}; },
  ]) {
    const s = snapshot();
    damage(s);
    assert.equal(ParkGame.load(s), null);
  }
  const s = snapshot();
  delete s.market[0].history;
  delete s.market[0].previous;
  const [first] = ParkGame.load(s).s.market;
  assert.deepEqual(first.history, [first.price]);
  assert.equal(first.previous, first.price);
});
test('新增效果卡：每张都能结算，读档后状态可复现', () => {
  const find = (deck, name) => EVENTS[deck].findIndex((e) => e.name === name);
  const play = (g, deck, name) => {
    g.drawCard(deck, find(deck, name));
    while (g.s.phase === 'intercept') g.intercept(false);
    g.reveal();
    assert.ok(g.effect(), name);
  };
  assert.ok(EVENTS.chance.length >= 10 && EVENTS.fate.length >= 10);
  for (const deck of ['chance', 'fate'])
    EVENTS[deck].forEach((_, i) => {
      const g = make(['penguin', 'whale', 'dog', 'frog']);
      own(g, 2, 0);
      g.s.ownership[2].level = 2;
      g.drawCard(deck, i);
      while (g.s.phase === 'intercept') g.intercept(false);
      g.reveal();
      assert.ok(g.effect(), deck + i);
      while (['rice', 'moving'].includes(g.s.phase)) assert.ok(g.aiMove());
      assert.ok(['end', 'debt'].includes(g.s.phase), deck + i + ' ' + g.s.phase);
      assert.ok(clone(g), deck + i);
    });
  let g = make(['frog', 'whale', 'dog']);
  own(g, 2, 0);
  g.s.ownership[2].level = 4;
  own(g, 8, 0);
  play(g, 'chance', '工程队支援');
  assert.equal(g.s.ownership[8].level, 1);
  const cash = g.player.money;
  play(g, 'fate', '设施年检');
  assert.equal(cash - g.player.money, 5 * 40);
  g.s.players[1].money = 30;
  const gift = g.player.money;
  play(g, 'chance', '破壳庆典');
  assert.equal(g.player.money - gift, 30 + 100);
  assert.equal(g.s.players[1].money, 0);
  // 巡护车：大肥鱼按过圈结算，进入募米再回到入口落地
  g = make(['whale', 'frog']);
  g.player.pos = 20;
  play(g, 'chance', '巡护车顺路');
  assert.equal(g.s.phase, 'rice');
  assert.equal(g.player.laps, 1);
  while (g.s.phase !== 'end') assert.ok(g.aiMove());
  assert.equal(g.player.pos, 0);
});
test('刀盾狗出发攒刀盾，盾可在交租时挡掉一半', () => {
  const g = make(['dog', 'frog']);
  assert.equal(g.player.blade, 0);
  assert.equal(g.player.guard, 1);
  assert.equal(g.s.players[1].laugh, 1);
  own(g, 4, 1);
  g.player.pos = 3;
  g.player.forced = 1;
  g.player.departures = BALANCE.dogEvery - 1;
  while (g.s.phase !== 'moving') g.roll();
  assert.equal(g.player.guard, 2);
  while (g.s.phase === 'moving') g.step();
  assert.equal(g.s.phase, 'rent');
  const raw = g.s.invoice.raw,
    before = g.player.money;
  assert.equal(g.payRent(true, true), false);
  assert.ok(g.payRent(false, true));
  assert.equal(before - g.player.money, Math.ceil(raw / 2));
  assert.equal(g.player.guard, 1);
});
test('贷款：利息随期限递增，提前还款按已用轮数计息，到期在本人回合开始自动扣还', () => {
  assert.ok(LOAN_TERMS.every((t, i) => !i || (t.rounds > LOAN_TERMS[i - 1].rounds && t.rate > LOAN_TERMS[i - 1].rate)));
  const g = make(['frog', 'naicha']);
  g.s.phase = 'end';
  g.player.pos = 7;
  assert.ok(g.borrow(1000, 1));
  const l = g.player.loans[0];
  assert.equal(loanDue(l), 1350);
  g.s.round += 5;
  assert.equal(loanPayoff(l, g.s.round), 1000 + Math.round(350 * 5 / 10));
  const cash = g.player.money;
  assert.ok(g.repayLoan(0));
  assert.equal(cash - g.player.money, 1175);
  assert.equal(g.player.loan, 0);
  // 奶茶的非租金费用减半不作用于还贷
  g.s.round = 1;
  g.s.current = 1;
  g.player.pos = 7;
  g.player.bankAccess = true;
  assert.ok(g.borrow(1000, 0));
  g.player.money = 1100;
  g.player.deposit = 300;
  g.s.round = 6;
  g.s.current = 0;
  g.s.phase = 'end';
  g.end();
  assert.equal(g.s.current, 1);
  assert.equal(g.player.loans.length, 0);
  assert.equal(g.player.money + g.player.deposit, 1400 - 1200);
  assert.equal(g.s.phase, 'roll');
  // 现金和存款都不够时进入欠款结算，还清后回到掷骰
  g.player.bankAccess = true;
  g.player.pos = 7;
  g.s.round = 6;
  assert.ok(g.borrow(500, 0));
  g.player.money = 100;
  g.player.deposit = 0;
  g.s.round = 11;
  g.s.current = 0;
  g.s.phase = 'end';
  g.end();
  assert.equal(g.s.phase, 'debt');
  assert.equal(g.s.debt.amount, 600);
  const restored = clone(g);
  restored.player.money = 600;
  assert.ok(restored.settle());
  assert.equal(restored.s.phase, 'roll');
  assert.equal(restored.s.current, 1);
});
test('股价波动加大；补给车直通把持牌人送到补给店并可以购物', () => {
  const g = make(['frog', 'whale']);
  const moves = [];
  for (let r = 0; r < 60; r++) {
    const before = g.s.market.map((m) => m.price);
    g.marketTick();
    g.s.market.forEach((m, i) => moves.push(Math.abs(m.price / before[i] - 1)));
  }
  assert.ok(Math.max(...moves) > 0.12, 'news shocks push past the daily swing');
  const i = EVENTS.fate.findIndex((e) => e.effect === 'shopTrip');
  g.s.phase = 'end';
  g.player.pos = 29;
  g.drawCard('fate', i);
  g.reveal();
  const tickets = g.player.tickets;
  assert.ok(g.effect());
  assert.equal(g.player.pos, 25);
  assert.equal(g.player.tickets, tickets + 20);
  assert.ok(g.canShop());
  assert.ok(g.shop('dice'));
});
test('影响股价的效果卡同时赠送 1 股', () => {
  for (const [deck, card] of Object.entries(EVENTS).flatMap(([d, list]) => list.filter((e) => e.effect === 'market').map((e) => [d, e]))) {
    const g = make(['frog', 'whale']);
    g.s.phase = 'end';
    g.drawCard(deck, EVENTS[deck].indexOf(card));
    g.reveal();
    const i = card.stock ?? 0,
      before = g.player.stocks[i];
    g.effect();
    assert.equal(g.player.stocks[i], before + 1, card.name);
    assert.match(card.text, /1 股/);
  }
});
test('园区突发事件：十种都能结算且不会造成欠款，读档可复现', () => {
  PARK_EVENTS.forEach((e, k) => {
    const g = make(['frog', 'whale', 'dog']);
    own(g, 1, 0);
    own(g, 8, 0);
    own(g, 12, 1);
    own(g, 18, 2);
    g.s.ownership[1].level = 3;
    g.s.ownership[18].level = 2;
    g.s.players[2].money = 10;
    const cash = g.s.players.map((p) => p.money);
    assert.ok(g.parkEvent(k), e.id);
    assert.equal(g.s.parkEvent.id, e.id);
    assert.ok(g.s.players.every((p) => p.money >= 0));
    assert.notEqual(g.s.phase, 'debt');
    if (e.id === 'sunspot') assert.equal(g.s.players[0].money - cash[0], 300);
    if (e.id === 'migration') assert.equal(g.s.players[1].money - cash[1], 300);
    if (e.id === 'storm') {
      assert.equal(cash[0] - g.s.players[0].money, 90);
      assert.equal(g.s.players[2].money, 0, '现金不够就付光');
    }
    if (e.id === 'anniversary') assert.ok(g.s.players.every((p, i) => p.money - cash[i] === 200));
    assert.deepEqual(clone(g).s, g.s);
  });
  // 开盘时按概率触发，第 1 轮不触发
  const g = make(['frog', 'whale']);
  let seen = 0;
  for (let r = 0; r < 80; r++) {
    g.s.round = r + 2;
    const seq = g.s.parkEventSeq;
    g.marketTick();
    if (g.s.parkEventSeq > seq) seen++;
  }
  assert.ok(seen > 10 && seen < 45, 'about 30% of rounds: ' + seen);
});
test('游客高峰周租金上涨 50%；流星雨让每人回合开始先翻命运卡，结算后照常掷骰', () => {
  let g = make(['frog', 'whale']);
  own(g, 4, 1);
  const normal = g.rent(4);
  g.parkEvent(PARK_EVENTS.findIndex((e) => e.id === 'rush'));
  assert.equal(g.rent(4), Math.round(normal * 1.5));
  g.s.round++;
  assert.equal(g.rent(4), normal, '只持续一轮');
  g = make(['frog', 'whale']);
  g.parkEvent(PARK_EVENTS.findIndex((e) => e.id === 'meteor'));
  assert.ok(g.s.players.every((p) => p.pendingDraw === 'fate'));
  g.s.phase = 'end';
  g.end();
  assert.equal(g.s.current, 1);
  assert.ok(['intercept', 'reveal'].includes(g.s.phase));
  assert.equal(g.s.draw.deck, 'fate');
  const reload = clone(g);
  while (!['roll', 'debt'].includes(g.s.phase) && g.s.current === 1) assert.ok(g.aiMove());
  assert.equal(g.s.players[1].pendingDraw, null);
  assert.ok(reload.s.draw.resume === 'roll');
});
test('抵押：借一半造价、租金减半、净资产不变；不能加盖拆除，可按 110% 赎回，变卖先还银行', () => {
  const g = make(['frog', 'whale']);
  own(g, 4, 0).level = 3;
  g.s.phase = 'end';
  const cost = g.cost(TILES[4], 3),
    lien = Math.round(cost * 0.5),
    rent = g.nominalRent(4),
    worth = g.worth(g.player),
    cash = g.player.money;
  assert.equal(g.mortgage(4), true);
  assert.equal(g.mortgage(4), false);
  assert.equal(g.player.money - cash, lien);
  assert.equal(g.worth(g.player), worth, '抵押只是借钱，净资产不变');
  assert.equal(g.nominalRent(4), Math.round(rent * 0.5));
  assert.ok(g.s.parkFeed.some((e) => e.text.includes('抵押')));
  Object.assign(g.player, { pos: 4, buildSite: 4, buildsUsed: 0, money: 99999 });
  assert.equal(g.canUpgrade(4), false);
  assert.equal(g.upgrade(4), false);
  assert.equal(g.demolish(4), false);
  assert.equal(g.cardTargets('build').some((t) => t.id === 4), false);
  assert.equal(g.buildingLimit({ ...g.s.ownership[4], tile: TILES[4] }), 3, '奶蛋免费加盖也跳过抵押地');
  assert.equal(g.redeemPrice(4), Math.round(lien * 1.1));
  assert.equal(g.unmortgage(4), true);
  assert.equal(g.player.money, 99999 - Math.round(lien * 1.1));
  assert.equal(g.s.ownership[4].mortgaged, false);
  assert.equal(g.nominalRent(4), rent);
  g.mortgage(4);
  const before = g.player.money;
  assert.equal(g.saleValue(4), Math.round(cost * RULES.propertySaleRatio) - lien);
  g.sell(4);
  assert.equal(g.player.money - before, Math.round(cost * RULES.propertySaleRatio) - lien, '不会再拿 115%');
  // 欠款时能抵押但不能赎回。
  own(g, 8, 0);
  g.s.phase = 'debt';
  g.s.debt = { amount: 999999, to: 1, label: '测试' };
  assert.equal(g.mortgage(8), true);
  assert.equal(g.canRedeem(8), false);
});
test('抵押地产在破产清算和被收购时先还银行；电脑有余钱会赎回', () => {
  let g = make(['frog', 'whale']);
  own(g, 4, 0).level = 3;
  const cost = g.cost(TILES[4], 3),
    lien = Math.round(cost * 0.5);
  g.player.money = 0;
  g.s.phase = 'debt';
  g.s.debt = { amount: 999999, to: 1, label: '测试' };
  g.mortgage(4);
  const creditor = g.s.players[1].money;
  assert.equal(g.bankrupt(), true);
  assert.equal(g.s.players[1].money - creditor, lien + Math.round(cost * RULES.propertySaleRatio) - lien);
  assert.ok(g.s.parkFeed.some((e) => e.text.includes('破产退出')));

  g = make(['frog', 'whale']);
  own(g, 4, 1).level = 2;
  g.s.current = 1;
  g.s.phase = 'end';
  assert.equal(g.mortgage(4), true);
  g.s.current = 0;
  const price = g.takeoverPrice(4),
    owed = g.lien(4),
    seller = g.s.players[1].money;
  Object.assign(g.player, { pos: 4, money: 99999 });
  g.player.cards.push('steal');
  g.s.phase = 'estate';
  assert.equal(g.resolveEstate(true), true);
  assert.equal(g.s.ownership[4].player, 0);
  assert.equal(g.s.ownership[4].mortgaged, false);
  assert.equal(g.s.players[1].money - seller, price - owed);

  g = make(['frog', 'whale']);
  own(g, 4, 0);
  g.s.phase = 'end';
  g.mortgage(4);
  g.player.money = 9000;
  g.aiMove();
  assert.equal(g.s.ownership[4].mortgaged, false);
});
test('开局 60 点券，每过一圈 30 点券', () => {
  const g = make(['frog', 'whale']);
  assert.equal(g.player.tickets, 60);
  g.completeLap();
  assert.equal(g.player.tickets, 90);
});
test('园区稽查：净资产最高者按 200 元与 3% 取高补缴，并列都缴，不会欠款', () => {
  const g = make(['frog', 'whale', 'dog']);
  const audit = PARK_EVENTS.findIndex((e) => e.id === 'audit');
  g.s.players.forEach((p) => (p.money = 5000));
  g.parkEvent(audit);
  assert.deepEqual(g.s.players.map((p) => p.money), [4800, 4800, 4800]);
  g.s.players[2].money = 20000;
  g.parkEvent(audit);
  assert.deepEqual(g.s.players.map((p) => p.money), [4800, 4800, 19400]);
  own(g, 4, 2).level = 5;
  g.s.players[2].money = 50;
  g.parkEvent(audit);
  assert.equal(g.s.players[2].money, 0);
});
test('目标净资产：至少为起始现金的 1.5 倍；有人达标的回合结束即收局，再来一局沿用设置', () => {
  assert.equal(make().goal(), 0);
  const g = ParkGame.start({ characters: ['frog', 'whale'], humans: [], seed: 3, startMoney: 6400, goal: 3000 });
  assert.equal(goalFloor(6400), 10000);
  assert.equal(g.goal(), 10000);
  assert.equal(g.player.money, 6400);
  g.player.money = 12000;
  g.s.phase = 'end';
  assert.equal(g.end(), true);
  assert.equal(g.s.phase, 'finished');
  assert.equal(g.s.winner, 0);
  const next = g.rematch();
  assert.equal(next.goal(), 10000);
  assert.equal(next.s.startMoney, 6400);
});
test('收支统计：房租按实付记账；出发技能现金计入技能收益；真实掷骰才记作本回合骰子', () => {
  let g = make(['naishu', 'whale']);
  own(g, 4, 1).level = 2;
  g.player.pos = 4;
  g.land();
  const cash = g.player.money;
  g.payRent();
  const paid = cash - g.player.money;
  assert.ok(paid > 0 && paid < g.nominalRent(4), '奶鼠按折后价付租');
  assert.equal(g.player.stats.rentPaid, paid);
  assert.equal(g.s.players[1].stats.rentReceived, paid);

  g = make(['naichong', 'frog']);
  while (g.s.phase !== 'moving') g.roll();
  assert.equal(g.s.rolledBy, 0);
  assert.equal(g.player.stats.skillIncome, 75);
  while (g.s.phase === 'moving') g.step();
  while (g.s.phase !== 'end') g.aiMove();
  g.end();
  assert.equal(g.s.rolledBy, null);
});
test('大肥鱼每次过圈敲盆时随机获得 1 股股票；园区稽查有插画', () => {
  const g = make(['whale', 'frog', 'dog']);
  assert.equal(g.char().name, '大肥鱼');
  assert.deepEqual([BALANCE.riceStocks, BALANCE.riceShares], [1, 1]);
  for (let lap = 1; lap <= 3; lap++) {
    g.s.rice = null;
    g.completeLap();
    assert.equal(g.player.stocks.reduce((a, b) => a + b, 0), lap);
    assert.equal(g.s.phase, 'rice');
  }
  assert.ok(existsSync(new URL('../jurassic/cards/park-audit.webp', import.meta.url)));
});
