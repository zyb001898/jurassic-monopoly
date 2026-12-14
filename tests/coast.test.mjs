import test from 'node:test';
import assert from 'node:assert/strict';
import { ParkGame } from '../jurassic/game.js';
import { permits, optionsAt, covers } from '../jurassic/coast.js';
import { TRAILS, ENTRIES } from '../jurassic/expeditions.js';
import { TILES } from '../jurassic/park.js';
import { stockOf, forecast } from '../jurassic/visitors.js';

function depart(gate, n = 5) {
  const g = ParkGame.start({ characters: ['penguin', 'frog'], humans: [true, false], seed: 7133 });
  g.s.handoff = null;
  g.player.pos = gate;
  Object.assign(g.s, { phase: 'moving', remaining: n, moveSteps: 0, moveTotal: n, dice: [n] });
  assert.ok(g.step());
  assert.equal(g.s.phase, 'branch');
  return g;
}
function finishMove(g) {
  let n = 0;
  while (g.s.phase === 'moving' && n++ < 32) assert.ok(g.step());
  assert.ok(n < 32);
  if (g.s.phase === 'buy') assert.ok(g.buy(true));
  assert.equal(g.s.phase, 'end');
}
const clone = (g) => ParkGame.load(structuredClone(g.s));
const own = (g, id, level = 0, player = 0, mortgaged = false) => {
  g.s.ownership[id] = { player, level, mortgaged, buildingType: 'residence' };
};
for (const d of TRAILS)
  test(d.name + '沿海招商只覆盖本段海岸，在落地后按标价签约一次', () => {
    let g = depart(d.gate);
    const before = structuredClone(g.s);
    assert.equal(g.sign(d.gate + 1), false);
    const target = TILES.filter((t) => t.kind === 'property' && t.id > d.gate && t.id < d.exit);
    assert.deepEqual(
      optionsAt(g, d.gate).map((o) => o.tile.id),
      target.map((t) => t.id),
    );
    assert.deepEqual(g.s, before);
    assert.ok(g.step(d.gate + 1));
    assert.equal(permits(g).length, 0);
    g = clone(g);
    finishMove(g);
    assert.equal(g.player.pos, d.exit);
    assert.deepEqual(
      permits(g).map((o) => o.tile.id),
      target.map((t) => t.id),
    );
    assert.ok(!covers(g.player, d.exit) && !covers(g.player, d.gate));
    const cash = g.player.money,
      t = target.at(-1);
    assert.ok(g.sign(t.id));
    assert.equal(g.player.money, cash - t.price);
    assert.equal(g.s.ownership[t.id].player, 0);
    assert.equal(g.s.ownership[t.id].level, 0);
    assert.equal(g.s.visitors[t.group], 1);
    assert.equal(forecast(g, stockOf(t.group)).heat, 1);
    assert.equal(g.sign(target[0].id), false);
    assert.equal(g.upgrade(d.exit), false);
    assert.equal(g.upgrade(t.id), false);
    assert.equal(permits(g).length, 0);
    g = clone(g);
    assert.ok(g.end());
    assert.deepEqual(g.s.players[0].permits, []);
    g = depart(d.gate);
    assert.ok(g.step(ENTRIES.get(d.gate).id));
    assert.deepEqual(g.player.permits, []);
  });
test('招商不能越权或透支，远程建设复用原有称号折扣、热度和上限', () => {
  const g = depart(11);
  own(g, 12, 0, 1);
  own(g, 14, 1, 0, true);
  own(g, 13, 2);
  const full = g.buildPrice(TILES[13]);
  g.player.affinity[0] = 3;
  g.player.title = 0;
  g.step(12);
  finishMove(g);
  const [offer] = permits(g);
  assert.equal(offer.tile.id, 13);
  assert.equal(offer.level, 3);
  assert.equal(offer.price, g.buildPrice(TILES[13]));
  assert.equal(offer.price, Math.ceil(full * .85));
  g.player.money = offer.price - 1;
  const before = structuredClone(g.s);
  for (const id of [12, 13, 14, 17, 0, NaN, '13', undefined]) assert.equal(g.sign(id), false);
  assert.deepEqual(g.s, before);
  g.player.money++;
  assert.equal(g.sign(13), true);
  assert.equal(g.player.money, 0);
  assert.equal(g.s.ownership[13].level, 3);
  assert.equal(g.s.visitors[2], 2);
});
test('多骰经过多个岔口也只有一个建设名额，招商资格不可跨回合或伪造', () => {
  let g = depart(5, 12);
  assert.ok(g.step(6));
  for (let i = 0; i < 6; i++) assert.ok(g.step());
  assert.equal(g.s.phase, 'branch');
  assert.ok(g.step(12));
  finishMove(g);
  assert.deepEqual(g.player.permits, [5, 11]);
  const saved = structuredClone(g.s);
  for (const bad of [[-1], [10], [5, 5], ['5'], {}, null]) {
    const state = structuredClone(saved);
    state.players[0].permits = bad;
    assert.equal(ParkGame.load(state), null);
  }
  g = clone(g);
  assert.ok(g.sign(6));
  assert.equal(g.sign(13), false);
  const ordinary = ParkGame.load(saved);
  assert.ok(ordinary.upgrade(17));
  assert.equal(ordinary.sign(13), false);
  const unused = ParkGame.load(structuredClone(g.s));
  assert.ok(unused.end());
  assert.deepEqual(unused.s.players[0].permits, []);
});

test('沿海报价和实际挂牌一致，预先列出己方联营及对手涨租', () => {
  const g = depart(11, 6);
  own(g, 14, 1, 1);
  g.step(12);
  finishMove(g);
  const before = structuredClone(g.s),
    mine = g.rent(17, undefined, null),
    theirs = g.rent(14, undefined, null);
  const quote = g.investmentQuote(TILES[13], 0);
  assert.equal(quote.tariff, 161);
  assert.ok(quote.ownGain > 0 && quote.rivalGain > 0);
  assert.deepEqual(g.s, before);
  assert.ok(g.sign(13));
  assert.equal(quote.tariff, g.rent(13, undefined, null));
  assert.equal(quote.ownGain, g.rent(17, undefined, null) - mine);
  assert.equal(quote.rivalGain, g.rent(14, undefined, null) - theirs);
  const paired = depart(19);
  own(paired, 5);
  paired.s.visitors[3] = 5;
  paired.step(20);
  finishMove(paired);
  const offer = paired.investmentQuote(TILES[21], 0);
  assert.equal(offer.heat, 5);
  assert.equal(offer.tariff, 750);
  assert.ok(paired.sign(21));
  assert.equal(offer.tariff, paired.rent(21, 0, null));
});
