import test from 'node:test';
import assert from 'node:assert/strict';
import { ParkGame } from '../jurassic/game.js';
import { PLACES, TILES, ORDER } from '../jurassic/park.js';
import { ENTRIES, TRAILS } from '../jurassic/expeditions.js';
import { walkPath, places } from '../jurassic/isle/route.js';
import { scoutingReport, demand, forecast, stockOf, flightsLeft, attract, heatPct } from '../jurassic/visitors.js';
import { renderAtlas } from '../jurassic/atlas.js';

const game = (extra = {}) => ParkGame.start({characters:['frog','dog'], seed: 300, ...extra});
const clone = (g) => ParkGame.load(JSON.parse(JSON.stringify(g.s)));
function move(g, n, pos = g.player.pos) {
  g.player.pos = pos;
  Object.assign(g.s, {phase:'moving', remaining:n, moveSteps:0, moveTotal:n, dice:[n]});
}
function walk(g) {
  let guard = 30;
  while (g.s.phase === 'moving' && guard--) assert.ok(g.step());
  assert.ok(guard > 0);
}
function own(g, id, player=1) {
  g.s.ownership[id] = {player, level: 0, buildingType:'residence', mortgaged:false};
}

test('四条支线接回海岸，无死路或跳格，漫游从所有地块均可出发', () => {
  assert.equal(places.length, 64);
  assert.equal(new Set(places.map(t=>t.name)).size,64);
  assert.equal((renderAtlas({interactive:true}).match(/data-place="/g)||[]).length, 64);
  for (const a of places) {
    for (const v of a.next) {
      const b = places[v], length = Math.hypot(a.x-b.x,a.z-b.z);
      assert.ok(length>3 && length<5.5, a.name);
      assert.ok(Math.abs(a.y-b.y)<1.65);
    }
    for (const b of places) {
      let k = a.id;
      for (const i of walkPath(k,b.id)) {
        assert.ok(places[k].next.includes(i) || places[i].next.includes(k));
        k=i;
      }
      assert.equal(k,b.id);
    }
  }
});

for (const [i,t] of TRAILS.entries()) for (const risk of [false,true]) {
  test(t.name + (risk ? '寻宝' : '补给') + ' · 经过岔口暂停、存档、相遇、返回外圈', () => {
    let g = game();
    move(g, risk ? 8 : 7, t.gate-1);
    walk(g);
    assert.equal(g.s.phase, 'branch');
    assert.equal(g.player.pos,t.gate);
    assert.equal(g.s.remaining, risk ? 7 : 6);
    const state = JSON.stringify(g.s);
    assert.equal(g.step(100),false);
    assert.equal(g.step(),false);
    assert.equal(JSON.stringify(g.s),state);
    g = clone(g);
    const start = ENTRIES.get(t.gate).id;
    assert.ok(g.step(start));
    assert.equal(g.player.affinity[i],1);
    walk(g);
    assert.equal(g.s.phase,'branch');
    assert.equal(g.player.pos,start+1);
    assert.ok(g.step(start + (risk ? 3 : 2)));
    walk(g);
    assert.equal(g.s.phase,'encounter');
    assert.equal(g.s.remaining,2);
    assert.equal(g.player.relics[i], +risk);
    if (!risk) assert.equal(g.player.money,5040);
    g=clone(g);
    const stock = stockOf(t.group), old=g.player.stocks[stock];
    assert.ok(g.encounter('tour'));
    assert.equal(g.encounter('tour'),false);
    assert.equal(g.player.affinity[i],3);
    assert.equal(g.player.title,i);
    assert.equal(g.s.visitors[t.group],3);
    assert.equal(g.player.stocks[stock],old+1);
    walk(g);
    assert.equal(g.s.phase,'buy');
    assert.equal(g.player.pos,t.exit);
    assert.equal(g.player.laps,0);
    const scores=structuredClone(g.player.affinity), bag=structuredClone(g.player.relics);
    g.player.reverse=true;
    move(g,5);
    walk(g);
    assert.equal(g.player.pos,risk ? start+1 : start);
    move(g,5);
    if (risk) assert.ok(g.step(start+3));
    else {
      assert.ok(g.step());
      assert.ok(g.step(start+2));
    }
    walk(g);
    assert.equal(g.player.pos,t.exit);
    assert.deepEqual(g.player.affinity,scores);
    assert.deepEqual(g.player.relics,bag);
    assert.equal(g.player.visits,1);
  });
}
test('恰好停在入口时先正常结算，下一次出发才选路，围栏也可在内岛截停', () => {
  const g = game();
  move(g,1,4);
  walk(g);
  assert.equal(g.s.phase, 'buy');
  move(g,3);
  walk(g);
  assert.equal(g.s.phase,'branch');
  g.s.blocks[36]=1;
  assert.ok(g.step(36));
  walk(g);
  assert.equal(g.s.phase,'end');
  assert.equal(g.player.pos,36);
  assert.equal(g.s.blocks[36],undefined);
  assert.equal(g.player.affinity[0],1);
});
test('霸王龙挚友只减免植食栖息地，叠加热度，挂牌和最低租金不受访客干扰', () => {
  const g = game(), p = g.player;
  p.affinity[2]=3;
  own(g,6);
  own(g,13);
  attract(g,1,2,'巡护');
  assert.equal(heatPct(g,6),10);
  const before = g.rent(6), meat = g.rent(13), floor = g.minimumRent();
  assert.ok(g.equip(2));
  assert.equal(g.rent(6),Math.round(before*.2));
  assert.equal(g.rent(13),meat);
  assert.equal(g.minimumRent(),floor);
  p.affinity[2]=6;
  assert.equal(g.rent(6),0);
  p.pos=6;
  g.land();
  assert.equal(g.s.phase,'end');
});
test('翼龙乘风在真正掷骰时扣次，保留第一骰，落地免租，过圈刷新，风羽独立结算', () => {
  let g=game();
  g.player.affinity[1]=3;
  assert.ok(g.equip(1));
  assert.ok(g.fly('wind'));
  assert.ok(g.fly(''));
  assert.equal(flightsLeft(g.player),1);
  assert.ok(g.fly('wind'));
  g.player.forced=2;
  g=clone(g);
  while (g.s.phase!=='moving') assert.ok(g.roll());
  assert.equal(g.s.dice.length,2);
  assert.equal(g.s.dice[0],2);
  assert.equal(g.s.remaining,2+g.s.dice[1]);
  assert.equal(g.s.moveTotal,g.s.remaining);
  assert.equal(flightsLeft(g.player),0);
  own(g,5);
  g.player.pos=5;
  g.land();
  assert.equal(g.s.phase,'end');
  g.completeLap();
  assert.equal(flightsLeft(g.player),1);
  assert.ok(g.end());
  assert.equal(g.s.players[0].flying,false);
  g.player.relics[1]=1;
  assert.ok(g.useRelic(1));
  while (g.s.phase!=='moving') g.roll();
  assert.equal(g.player.relics[1],0);
  assert.equal(g.s.dice.length,2);
});
test('守林员省建设费，产权估值稳定，遗物和海生引航按各自时机结算', () => {
  const g=game(), p=g.player, t=TILES[1];
  own(g,1,0);
  p.affinity=[3,0,0,6];
  const basis = g.buildPrice(t), cost = g.cost(t,1);
  assert.ok(g.equip(0));
  assert.equal(g.buildPrice(t),Math.ceil(.75*basis));
  assert.equal(g.cost(t,1),cost);
  p.relics=[1,0,1,1];
  assert.ok(g.useRelic(3));
  assert.equal(p.stocks[3],2);
  assert.ok(g.useRelic(0));
  assert.ok(p.cards.includes('build'));
  assert.equal(g.useRelic(0),false);
  assert.equal(g.useRelic(2),false);
  assert.ok(g.equip(3));
  const money = p.money;
  own(g,24);
  move(g,1,23);
  walk(g);
  assert.equal(p.money,money+260);
  assert.equal(g.s.phase,'rent');
  assert.ok(g.useRelic(2));
  assert.equal(g.s.phase,'end');
  assert.equal(p.money,money+260);
});
test('旧四股存档迁移到六股，成本与持仓保留，净买卖与分区客流影响下一轮', () => {
  const a=game(), raw=structuredClone(a.s);
  raw.market.length=4;
  delete raw.visitors;
  for (const p of raw.players) {
    p.stocks.length=p.stockBook.length=4;
    p.stocks[1]=2;
    p.stockBook[1].cost=123;
    for(const k of ['title','affinity','relics','visits','sites','flights','flyWith','flying']) delete p[k];
  }
  const g=ParkGame.load(raw);
  assert.equal(g.player.stockBook.length,6);
  assert.equal(g.player.stockBook[1].cost,123);
  assert.equal(g.player.stocks[1],2);
  assert.equal(g.player.title,-1);
  const base=clone(g), m=g.s.market[5], old=m.price;
  assert.equal(g.trade(6,1),false);
  assert.equal(g.trade(5,-1),false);
  assert.ok(g.trade(5,16));
  assert.equal(m.price,old);
  assert.equal(demand(1000),8);
  assert.equal(demand(-1000),-8);
  assert.ok(g.trade(5,-4));
  attract(g,0,3,'活动');
  assert.deepEqual(forecast(g,5),{heat:3,flow:6,lift:9});
  g.marketTick();
  base.marketTick();
  assert.ok(m.price>base.s.market[5].price);
  assert.equal(m.orders,0);
  assert.equal(m.lastOrders,12);
  assert.equal(g.s.visitors[0],2);
  assert.deepEqual(clone(g).s,g.s);
  assert.equal(g.position(5).qty,12);
  const bad = structuredClone(g.s);
  bad.players[0].title=3;
  assert.equal(ParkGame.load(bad),null);
});
test('固定种子整局可在岔口和相遇时读档复现，电脑能走两条支路并获称号', () => {
  const config = { characters:ORDER.slice(0,6),humans:[],rounds:35,seed:2765 };
  let g = game(config);
  const b = game(config), visited = new Set();
  for(let n=0;g.s.phase!=='finished' && n<15000;n++) {
    if(['branch','encounter'].includes(g.s.phase)) g=clone(g);
    if (g.s.phase==='moving') visited.add(PLACES[g.player.pos].stop);
    assert.equal(g.aiMove(),true,g.s.phase);
    assert.equal(b.aiMove(),true,b.s.phase);
  }
  assert.equal(g.s.phase,'finished');
  assert.ok(visited.has('camp') && visited.has('relic'));
  assert.ok(g.s.players.some(p=>p.title>=0));
  // Compare canonical save states. Legacy deeds gain an explicit mortgaged flag on load.
  assert.deepEqual(clone(g).s,clone(b).s);
});

test('迅猛龙小队示警，到下次过圈前可以带路绕开一处围栏', () => {
  let g=game();
  own(g,14);
  g.s.blocks[15]=1;
  g.s.blocks[16]=1;
  move(g,5,12);
  assert.ok(g.step());
  assert.equal(g.player.pos,13);
  g=clone(g);
  const report=scoutingReport(g);
  assert.equal(report.length,6);
  assert.equal(report[0].rent,g.rent(14));
  assert.equal(report[1].fence,true);
  walk(g);
  assert.equal(g.player.pos,16);
  assert.equal(g.s.blocks[15],1);
  assert.equal(g.s.blocks[16],undefined);
  assert.equal(g.player.scouting,false);
  g.player.scouting=true;
  g.completeLap();
  assert.deepEqual(scoutingReport(g),[]);
});
