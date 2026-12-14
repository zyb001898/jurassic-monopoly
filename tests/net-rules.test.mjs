import assert from 'node:assert/strict';
import test from 'node:test';
import { CARDS } from '../dist/content.js';
import { portfolio } from '../dist/portfolio.js';
import { ParkGame, auctionMinimum } from '../jurassic/game.js';
import { EVENTS, PARK_EVENTS } from '../jurassic/park.js';
import { applyAction, viewFor } from '../multiplayer/rules.mjs';

function start(characters = ['frog', 'dog'], humans = characters.map(() => true)) {
  const g = ParkGame.start({ characters, humans, seed: 98761 });
  g.s.handoff = null;
  return g;
}
const own = (g, id, player, level = 0) =>
  g.s.ownership[id] = { player, level, buildingType: 'residence', mortgaged: false };
const at = (g, id) => {
  g.player.pos = id;
  g.land();
};
const accept = (g, seat, action, fields = {}) => {
  assert.equal(applyAction(g, seat, { action, ...fields }), true, action);
  assert.equal(g.s.handoff, null);
};
const reject = (g, seat, ...ops) => {
  const before = structuredClone(g.s);
  for (const op of ops) {
    assert.equal(applyAction(g, seat, typeof op === 'string' ? { action: op } : op), false, JSON.stringify(op));
    assert.deepEqual(g.s, before, 'rejection changed state: ' + JSON.stringify(op));
  }
};

test('联机只接受当前操作席的明确意图，拒绝伪造骰子、换席、非法命令及自动阶段操作', () => {
  const g = start();
  for (const seat of [1, '0', null, [], -1, 100]) reject(g, seat, 'roll');
  reject(g, 0, null, [], { action: ['roll'] }, Object.create({ action: 'roll' }),
    Object.assign(Object.create({ seat: 0 }), { action: 'roll' }), 'constructor',
    'aiMove', 'rng', 'prepareHandoff', 'acceptTurn', 'land', 'finish', 'step', 'end', 'use',
    { action: 'roll', seat: 1 }, { action: 'roll', dice: [6] }, 'roll:6', 'roll:', 'roll ',
    'upgrade:9999', 'diceCount:1', 'diceCount:3', 'fly:cancel', 'dig:0', 'settle', 'route:1',
    'equip:10', 'equip:constructor', 'trade:0:10', 'trade:1:buy', 'shop:__proto__');
  g.player.pos = 5;
  accept(g, 0, 'use:0', { target: 4 });
  accept(g, 0, 'roll');
  assert.equal(g.s.phase, 'departure');
  reject(g, 0, 'roll', 'end', 'use:0', 'route:6', 'buy', 'passBid');
  assert.ok(g.aiMove());
  assert.equal(g.s.phase, 'moving');
  reject(g, 0, 'route:6', 'roll', 'end', 'use:0', { action: 'trade:0:buy', lot: 1 });
  assert.ok(g.aiMove());
  assert.equal(g.s.phase, 'branch');
  reject(g, 1, 'route:36');
  reject(g, 0, 'route:37', 'route:36:1', 'route:', 'route:0x24', 'route:036', 'roll', 'end');
  accept(g, 0, 'route:36');
  assert.equal(g.player.affinity[0], 1);
  assert.ok(g.aiMove() && g.aiMove());
  accept(g, 0, 'route:38');
  assert.ok(g.aiMove());
  reject(g, 0, 'encounter:sell', 'route:42', 'relic:0', 'end');
  accept(g, 0, 'encounter:care');
  assert.equal(g.player.title, 0);
  assert.ok(g.aiMove());
  accept(g, 0, 'end');
  assert.equal(g.s.current, 1);
  reject(g, 0, 'roll', 'end');
  g.player.human = false;
  reject(g, 1, 'roll');
  g.player.human = true;
  g.finish();
  reject(g, 1, 'roll', 'end', 'rematch');
});

test('全部道具须按原时机出牌，自用卡不得带目标，控骰、路障、换位和地产卡逐项校验目标', () => {
  for (const [key, card] of Object.entries(CARDS)) {
    const g = start();
    g.player.cards = [key];
    g.player.pos = 1;
    g.s.players[1].pos = 4;
    own(g, 1, key === 'steal' ? 1 : 0, 1);
    if (key === 'steal') at(g, 1);
    const target = card.target === 'self' ? {} : { target: 1 };
    const invalid = ['use:', 'use:-1', 'use:0.0', 'use:+0', 'use:00', 'use:1', 'use:1e2',
      'use:constructor', 'use:0:', 'use:undefined', 'use:NaN', 'use:9007199254740992',
      'use:0:true', 'use: 0', 'use:0\n'].map(action => ({ action, ...target }));
    reject(g, 0, ...invalid, { action: 'use:0', ...target, key: 'dice' });
    reject(g, 1, { action: 'use:0', ...target });
    if (card.target !== 'self') reject(g, 0, 'use:0');
    else reject(g, 0, { action: 'use:0', target: 1 });
    for (const bad of [undefined, null, true, '1', 1.2, 999, -1, NaN, Infinity, [1], {}, 0])
      reject(g, 0, { action: 'use:0', target: bad });
    accept(g, 0, 'use:0', target);
    assert.equal(g.player.cards.length, 0, key);
    if (key === 'steal') {
      assert.equal(g.s.ownership[1].player, 0);
      assert.equal(g.s.phase, 'end');
    }
  }
});

test('竞拍只允许当前出价者按档位操作，轮到其他玩家时不能替原玩家处置地产、手牌或持仓', () => {
  const g = start();
  own(g, 4, 0);
  at(g, 1);
  reject(g, 1, 'buy');
  accept(g, 0, 'skipBuy');
  const opening = auctionMinimum(g);
  reject(g, 0, 'bid:0', 'bid:1', 'bid:1e2', 'bid:100:0', 'bid:-100', 'roll');
  accept(g, 0, 'bid:100');
  assert.equal(g.actor.id, 1);
  assert.equal(g.player.id, 0);
  reject(g, 0, 'bid', 'passBid', 'end');
  reject(g, 1, 'end', 'use:1', 'sell:4', 'mortgage:4', { action: 'trade:0:buy', lot: 1 });
  const bid = auctionMinimum(g) + 500;
  assert.ok(bid > opening + 100);
  const cash = g.actor.money;
  accept(g, 1, 'bid:500');
  accept(g, 0, 'passBid');
  assert.equal(g.s.ownership[1].player, 1);
  assert.equal(g.s.players[1].money, cash - bid);
  reject(g, 0, 'passBid', 'bid', 'upgrade:1');
  accept(g, 0, 'end');
  reject(g, 0, 'roll');
});

test('购地、建设、沿海招商、抵押和变卖按标价、产权、位置与本回合建设次数校验', () => {
  const g = start();
  at(g, 1);
  reject(g, 0, 'buy:1', { action: 'buy', price: 0 });
  accept(g, 0, 'buy');
  const price = g.buildPrice(g.tiles[1]), cash = g.player.money;
  reject(g, 1, 'upgrade:1', 'sell:1', 'mortgage:1');
  reject(g, 0, 'upgrade:99', 'upgrade:0', 'upgrade:01', 'upgrade', 'buy');
  accept(g, 0, 'upgrade:1');
  assert.equal(g.player.money, cash - price);
  assert.equal(g.s.ownership[1].level, 1);
  reject(g, 0, 'upgrade:1', 'redeem:1');
  accept(g, 0, 'mortgage:1');
  reject(g, 0, 'mortgage:1');
  accept(g, 0, 'redeem:1');
  const sale = g.saleValue(1), before = g.player.money;
  accept(g, 0, 'sell:1');
  assert.equal(g.player.money, before + sale);
  reject(g, 0, 'sell:1');
  accept(g, 0, 'end');

  g.player.pos = 5;
  accept(g, 1, 'use:0', { target: 5 });
  accept(g, 1, 'roll');
  assert.ok(g.aiMove() && g.aiMove());
  accept(g, 1, 'route:6');
  for (let n = 0; n < 5; n++) assert.ok(g.aiMove());
  assert.deepEqual(g.player.permits, [5]);
  reject(g, 1, 'sign:6');
  accept(g, 1, 'buy');
  reject(g, 1, 'sign:5', 'sign:7', 'sign:12', 'sign:99');
  accept(g, 1, 'sign:6');
  assert.equal(g.s.ownership[6].player, 1);
  reject(g, 1, 'sign:6', 'sign:8', 'upgrade:10');
});

test('最低出价、收购和正常交租只结算一次，不允许自定义价格或收款人', () => {
  const g = start();
  at(g, 1);
  accept(g, 0, 'skipBuy');
  const bid = auctionMinimum(g);
  reject(g, 0, { action: 'bid', amount: 1 });
  accept(g, 0, 'bid');
  assert.equal(g.s.auction.bid, bid);
  accept(g, 1, 'passBid');
  accept(g, 0, 'end');
  g.player.cards = ['steal'];
  at(g, 1);
  reject(g, 0, 'takeEstate', 'leaveEstate');
  reject(g, 1, 'pay', 'guardRent', 'takeEstate:1');
  accept(g, 1, 'leaveEstate');
  const amount = g.s.invoice.raw, owner = g.s.players[0], before = owner.money;
  reject(g, 1, 'takeEstate', { action: 'pay', to: 1 });
  accept(g, 1, 'pay');
  assert.equal(owner.money, before + amount);
  reject(g, 1, 'pay');
  at(g, 1);
  const price = g.takeoverPrice(1);
  accept(g, 1, 'takeEstate');
  assert.equal(g.s.ownership[1].player, 1);
  assert.equal(owner.money, before + amount + price);
  reject(g, 1, 'takeEstate', 'pay');
});

test('索道和遗物只给本人选择，乘风预订可撤销，消耗发生在出发时', () => {
  const g = start();
  g.player.relics = [1, 1, 1, 1];
  reject(g, 0, 'ride', 'stay', 'relic:2');
  accept(g, 0, 'relic:0');
  assert.equal(g.player.cards.at(-1), 'build');
  accept(g, 0, 'relic:3');
  assert.equal(g.player.stocks[3], 2);
  accept(g, 0, 'fly:feather');
  assert.equal(viewFor(g, 1).players[0].flyWith, '');
  reject(g, 0, 'relic:1', 'fly:feather', 'fly:wind');
  accept(g, 0, 'fly:cancel');
  accept(g, 0, 'relic:1');
  assert.equal(g.player.relics[1], 1);
  accept(g, 0, 'roll');
  assert.ok(g.aiMove());
  assert.equal(g.s.dice.length, 2);
  assert.equal(g.player.relics[1], 0);
  at(g, 9);
  reject(g, 1, 'ride', 'stay');
  accept(g, 0, 'ride');
  assert.equal(g.player.pos, 27);
  reject(g, 0, 'ride', 'stay');
  at(g, 27);
  accept(g, 0, 'stay');
  assert.equal(g.player.pos, 27);
});

test('持刀人可抢未揭晓卡并决定举盾或留用，不能借机操作原玩家，道具身份只发给所属席', () => {
  const g = start();
  const dog = g.s.players[1];
  dog.blade = 2;
  g.drawCard('fate', 0);
  for (const id of [0, 1]) assert.ok(!('index' in viewFor(g, id).draw));
  reject(g, 0, 'steal', 'passCard', 'flip', 'effect');
  reject(g, 1, 'flip', 'guard', 'use:1', 'roll', 'end');
  accept(g, 1, 'steal');
  assert.equal(g.actor.id, 1);
  for (const id of [0, 1]) assert.ok(!('index' in viewFor(g, id).draw));
  reject(g, 0, 'flip');
  accept(g, 1, 'flip');
  assert.equal(viewFor(g, 0).draw.index, 0);
  reject(g, 1, 'keep', 'ward', 'flip', 'use:1');
  reject(g, 0, 'guard', 'effect');
  accept(g, 1, 'guard');
  assert.equal(dog.guard, 0);
  assert.equal(g.s.phase, 'end');
  g.drawCard('fate', 4);
  accept(g, 1, 'steal');
  accept(g, 1, 'flip');
  accept(g, 1, 'keep');
  assert.deepEqual(viewFor(g, 0).players[1].heldEvents, [null]);
  assert.deepEqual(viewFor(g, 1).players[1].heldEvents, ['lost-camera']);
  reject(g, 0, 'playHeld:0');
  reject(g, 1, 'playHeld:0');
  accept(g, 0, 'end');
  accept(g, 1, 'playHeld:0');
  assert.equal(dog.heldEvents.length, 0);
  reject(g, 1, 'playHeld:0');
});

test('付租阶段不能跳过、交易或临时使用背包卡，免租与举盾按受款人、付款人和时机结算', () => {
  const g = start();
  own(g, 1, 1);
  at(g, 1);
  reject(g, 1, 'pay', 'laugh');
  reject(g, 0, 'guardRent', 'roll', 'end', 'use:1', 'skipBuy', 'relic:2', 'takeEstate',
    { action: 'trade:0:buy', lot: 1 });
  accept(g, 0, 'laugh');
  assert.equal(g.player.laugh, 0);
  at(g, 1);
  reject(g, 0, 'laugh');
  g.player.relics[2] = 1;
  accept(g, 0, 'relic:2');
  assert.equal(g.player.relics[2], 0);
  accept(g, 0, 'end');
  own(g, 4, 0);
  at(g, 4);
  const charge = Math.ceil(g.s.invoice.raw / 2), money = g.player.money;
  accept(g, 1, 'guardRent');
  assert.equal(g.player.money, money - charge);
  assert.equal(g.player.guard, 0);
  reject(g, 1, 'pay', 'guardRent');
});

test('债务结算跟随实际付款人，交还原行动席后不再接受付款人的指令', () => {
  const g = start();
  g.s.players[1].money = 0;
  own(g, 1, 1, 1);
  g.bill(1, 150, 0, 'rice', '募米', 'end');
  assert.equal(g.actor.id, 1);
  reject(g, 0, 'bankrupt', 'settle', 'mortgage:1');
  reject(g, 1, 'settle', 'use:1', 'roll', 'end', { action: 'trade:0:buy', lot: 1 });
  accept(g, 1, 'mortgage:1');
  reject(g, 1, 'redeem:1');
  accept(g, 1, 'settle');
  assert.equal(g.actor.id, 0);
  reject(g, 1, 'bankrupt', 'settle', 'roll');
});

test('刀盾狗可放弃截牌，截牌后若被罚破产则让原玩家继续行动', () => {
  const g = start(['frog', 'dog', 'whale']);
  const dog = g.s.players[1];
  dog.blade = 1;
  g.player.eventWard = true;
  g.drawCard('fate', 0);
  accept(g, 1, 'passCard');
  assert.equal(dog.blade, 1);
  accept(g, 0, 'flip');
  accept(g, 0, 'ward');
  assert.equal(g.player.eventWard, false);
  dog.money = 0;
  g.drawCard('fate', 0);
  accept(g, 1, 'steal');
  accept(g, 1, 'flip');
  reject(g, 0, 'effect');
  accept(g, 1, 'effect');
  assert.equal(g.s.phase, 'debt');
  assert.equal(g.actor.id, 1);
  reject(g, 0, 'settle', 'bankrupt');
  accept(g, 1, 'bankrupt');
  assert.equal(dog.alive, false);
  assert.equal(g.actor.id, 0);
  reject(g, 1, 'bankrupt', 'end');
  accept(g, 0, 'end');
  assert.equal(g.actor.id, 2);
});

test('所有机会和命运卡在翻牌前不可见，翻牌后结算与直接调用单机引擎一致', () => {
  for (const [deck, cards] of Object.entries(EVENTS)) {
    for (const [i, card] of cards.entries()) {
      const g = start();
      own(g, 4, 0, 2);
      g.drawCard(deck, i);
      for (const seat of [0, 1]) assert.equal(viewFor(g, seat).draw.index, undefined);
      const offline = new ParkGame(structuredClone(g.s));
      assert.ok(offline.reveal() && offline.effect());
      accept(g, 0, 'flip');
      assert.equal(viewFor(g, 1).draw.index, i);
      if (!card.bad) reject(g, 0, 'guard', 'ward');
      if (!card.bagId) reject(g, 0, 'keep');
      accept(g, 0, 'effect');
      assert.deepEqual(g.s, offline.s, card.name);
      reject(g, 0, 'effect', 'flip', 'keep');
    }
  }
});

test('银行、股票、车辆和商店限制参数类型、交易档位及营业地点', () => {
  const g = start();
  reject(g, 0, { action: 'bank:deposit', amount: 100 }, 'shop:ward', 'vehicle:1');
  g.player.pos = 7;
  for (const amount of [0, -1, '1', 4.8, Infinity, null, [1], true, 2**53]) {
    reject(g, 0, { action: 'bank:deposit', amount }, { action: 'bank:borrow', amount });
  }
  for (const term of [null, '0', -1, 3, 'length', {}, true])
    reject(g, 0, { action: 'bank:borrow', amount: 1000, term });
  accept(g, 0, 'bank:deposit', { amount: 100 });
  accept(g, 0, 'bank:withdraw', { amount: 100 });
  accept(g, 0, 'bank:borrow', { amount: 1000, term: 2 });
  assert.equal(g.player.loans[0].until, 16);
  accept(g, 0, 'repayLoan:0');
  for (const lot of ['1', 0, 2, -5, 1.3, 20, 9999, null, true])
    reject(g, 0, { action: 'trade:1:buy', lot });
  accept(g, 0, 'trade:0:buy', { lot: 5 });
  accept(g, 0, 'trade:0:sell', { lot: 10 });
  assert.equal(g.player.stocks[0], 0);
  g.player.pos = 25;
  reject(g, 0, 'shop:missing', 'shop:constructor', 'vehicle:999');
  accept(g, 0, 'shop:ward');
  accept(g, 0, 'vehicle:1');
  accept(g, 0, 'diceCount:1');
});

test('称号、地质馆和开石结果在确认前不暴露其他岩石，也不能重复领取', () => {
  const g = start();
  g.player.affinity[1] = 7;
  accept(g, 0, 'equip:1');
  accept(g, 0, 'fly:wind');
  reject(g, 0, 'fly:wind', 'equip:-1');
  accept(g, 0, 'fly:cancel');
  accept(g, 0, 'equip:-1');
  at(g, 33);
  g.s.excavation.rocks = ['skull', 'stone', 'tooth'];
  assert.ok(!('rocks' in viewFor(g, 0).excavation));
  reject(g, 0, 'dig:donate', 'dig:3', 'dig:01', 'end');
  accept(g, 0, 'dig:0');
  assert.deepEqual(viewFor(g, 1).excavation, { rock: 0, prize: 'skull', stock: null });
  reject(g, 0, 'dig:1', 'dig:done', 'dig:collect');
  accept(g, 0, 'dig:donate');
  assert.equal(g.player.affinity[2], 4);
  reject(g, 0, 'dig:sell', 'dig:donate');
});

test('地质馆每种奖励只按所选岩石结算，未选的两块不会出现在任何视图里', () => {
  for (const prize of ['stone', 'plant', 'tooth', 'amber', 'egg', 'skull']) {
    const g = start();
    at(g, 33);
    g.s.excavation.rocks[2] = prize;
    for (const seat of [0, 1]) {
      assert.deepEqual(viewFor(g, seat).excavation, { rock: null, prize: null, stock: null });
    }
    reject(g, 1, 'dig:2');
    accept(g, 0, 'dig:2');
    assert.equal(g.s.excavation.prize, prize);
    for (const seat of [0, 1]) assert.ok(!Object.hasOwn(viewFor(g, seat).excavation, 'rocks'));
    const collect = prize === 'skull' ? 'sell' : 'done';
    const offline = new ParkGame(structuredClone(g.s));
    assert.ok(offline.dig(collect));
    accept(g, 0, 'dig:' + collect);
    assert.deepEqual(g.s, offline.s);
    reject(g, 0, 'dig:2', 'dig:' + collect);
  }
});

test('六席混合局的公开事件、募米、结算排名和余额一致，自动阶段不能代操作', () => {
  const g = start(['whale', 'dog', 'frog', 'penguin', 'naidan', 'naicha'],
    [true, true, true, false, false, false]);
  for (const i of PARK_EVENTS.keys()) assert.ok(g.parkEvent(i));
  g.drawCard('chance', EVENTS.chance.findIndex(e => e.effect === 'lap'));
  accept(g, 0, 'flip');
  accept(g, 0, 'effect');
  assert.equal(g.s.phase, 'rice');
  for (let i = 0; i < 5; i++) {
    reject(g, 0, 'pay', 'end', 'nextRice');
    assert.ok(g.aiMove());
  }
  assert.equal(g.s.phase, 'end');
  g.finish();
  const ranks = game => game.ranking().map(p => [p.id, game.assets(p)]);
  for (const p of g.s.players.filter(p => p.human)) {
    const state = JSON.parse(JSON.stringify(viewFor(g, p.id)));
    assert.deepEqual(state.parkEvent, g.s.parkEvent);
    assert.equal(state.parkFeed.length, g.s.parkFeed.length);
    for (const player of state.players) {
      assert.equal(player.pendingDraw, undefined);
      assert.deepEqual(player.cards, p.id === player.id ? p.cards : Array(player.cards.length).fill(null));
    }
    const projected = new ParkGame(state);
    assert.deepEqual(ranks(projected), ranks(g));
    assert.equal(state.winner, g.s.winner);
  }
});

test('客户端视图独立且不泄漏种子、对手手牌、遗物、持仓成本、未公开状态或私人日志', () => {
  const g = start(['frog', 'dog'], [true, false]);
  g.s.mode.fixedSeed = 7;
  g.s.futureField = 'secret';
  const dog = g.s.players[1];
  Object.assign(dog, { cards: ['ward'], heldEvents: ['lost-camera'], relics: [2, 1, 1, 7], token: 'secret' });
  dog.stockBook[0].cost = 1789;
  dog.stockTrades.push({ stock: 0, price: 1789 });
  const lines = ['刀盾狗购买「奶伴护盾卡」−30 点券', '刀盾狗获得「奶蛙回头卡」。',
    '刀盾狗翻开「失物招领」。', '刀盾狗把「失物招领」收入背包。', '刀盾狗获得风羽 ×1'];
  for (const line of lines) g.log(line);
  g.s.aiHistory.push({ round: 1, seat: 1, lines });
  g.s.adventure = { tone: 'relic', player: 1, text: '获得风羽 ×1' };
  const saved = structuredClone(g.s);
  const v = viewFor(g, 0);
  assert.deepEqual(g.s, saved);
  assert.doesNotMatch(JSON.stringify(v), /secret|[sS]eed|lost-camera|奶伴护盾卡|奶蛙回头卡|失物招领|风羽|1789/);
  assert.deepEqual(v.players[0].cards, g.player.cards);
  assert.deepEqual(v.players[1].cards, [null]);
  assert.deepEqual(v.players[1].heldEvents, [null]);
  assert.deepEqual(v.players[1].relics, [null, null, null, null]);
  const client = new ParkGame(JSON.parse(JSON.stringify(v)));
  assert.equal(client.actor.id, 0);
  assert.equal(portfolio(client, client.s.players[1]).positions[0].cost, null);
  assert.deepEqual(client.assets(client.s.players[1]), g.assets(dog));
  v.players[0].cards.pop();
  v.market[0].price = -10;
  assert.deepEqual(g.s, saved);
});
