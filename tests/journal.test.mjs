import test from 'node:test';
import assert from 'node:assert/strict';
import { ParkGame } from '../jurassic/game.js';
import { PLACES, ZONES } from '../jurassic/park.js';
import { TRAILS } from '../jurassic/expeditions.js';
import { fieldBook, previewWalk, stopText } from '../jurassic/fieldbook.js';
import { exchange } from '../jurassic/exchange.js';
import { SPECIES } from '../jurassic/species.js';

const options = {
  art: { animals: Object.fromEntries(SPECIES.map(({ id }) => [id, 'animal-' + id])) },
  btn: (key, text, cls, disabled) =>
    '<button data-act="' + key + '"' + (disabled ? ' disabled' : '') + '>' + text + '</button>',
  esc: String,
};
const book = fieldBook(options);
const start = () => ParkGame.start({ characters: ['frog', 'dog'], humans: [true, false], seed: 623 });
const pick = (id, left) => {
  const g = start();
  g.player.pos = id;
  Object.assign(g.s, { phase: 'branch', remaining: left, moveTotal: left, moveSteps: 0, dice: [left] });
  return g;
};
test('八个路口按实际步数预告落点，预览和翻图不改变存档或随机序列', () => {
  let cases = 0;
  for (const origin of PLACES.filter((t) => t.next.length === 2)) {
    for (const first of origin.next) {
      for (const n of [1, 2, 3, 4, 5, 6, 8, 12, 18, 24]) {
        const g = pick(origin.id, n),
          saved = JSON.stringify(g.s);
        const info = previewWalk(g, first);
        assert.ok(book.chosen(g).includes('route:' + first));
        assert.equal(JSON.stringify(g.s), saved);
        assert.ok(g.step(first));
        while (g.s.remaining > 0 && g.s.phase !== 'branch') {
          if (g.s.phase === 'encounter') {
            g.encounter('care');
            continue;
          }
          if (g.s.phase === 'rice') {
            g.nextRice();
            continue;
          }
          if (g.s.phase !== 'moving') break;
          g.step();
        }
        assert.equal(info.tile.id, g.player.pos, origin.name + ' -> ' + PLACES[first].name + ' / ' + n);
        assert.equal(info.arrival, g.s.remaining === 0);
        cases++;
      }
    }
  }
  assert.equal(cases, 160);
  for (const t of PLACES.filter((t) => t.kind === 'trail')) assert.ok(stopText(t));
  const g = start(),
    s = JSON.stringify(g.s);
  const html = book.map(g, 0);
  assert.equal(html.match(/data-place="/g)?.length, 64);
  assert.equal(JSON.stringify(g.s), s);
});
test('途经迅猛龙谷能越过一道围栏，预览会在下一处围栏停下', () => {
  const g = pick(11, 6);
  g.s.blocks = { 14: 1, 16: 1 };
  const trip = previewWalk(g, 12);
  assert.deepEqual(trip.trail, [12, 13, 14, 15, 16]);
  assert.ok(trip.arrival && trip.blocked);
  assert.match(book.chosen(g), /围栏截停 · 琥珀丘/);
  const old = structuredClone(g.s.blocks);
  g.player.sites.push(13);
  assert.equal(previewWalk(g, 12).tile.id, 14);
  assert.deepEqual(g.s.blocks, old);
});
test('相遇时显示竞争地产、封顶客流和可实际取得的亲和', () => {
  for (const [i, d] of TRAILS.entries()) {
    const g = start();
    const bond = PLACES.find((t) => t.trail === i && t.stop === 'bond');
    const land = PLACES.find((t) => t.kind === 'property' && t.group === d.group);
    g.player.pos = bond.id;
    g.s.phase = 'encounter';
    g.s.remaining = 0;
    g.s.ownership[land.id] = { player: 1, level: 0 };
    g.player.affinity[i] = 5;
    g.s.visitors[d.group] = 4;
    const html = book.chosen(g);
    assert.match(html, /再得 2 点升二阶/);
    assert.match(html, /照顾幼龙.*亲和 \+2 · 20 点券/);
    assert.match(html, /开放导览.*亲和 \+1 · 1 股/);
    g.player.affinity[i] = 11;
    assert.equal(book.chosen(g).match(/亲和 \+1/g)?.length, 2);
    g.player.affinity[i] = 12;
    assert.doesNotMatch(book.chosen(g), /亲和 \+/);
    assert.match(html, /对手的 1 块地/);
    assert.match(html, /4 → 5 级 · 区内租金 \+25%/);
    assert.doesNotMatch(html, /客流 4 → 7/);
    assert.ok(html.includes(ZONES[d.group]));
  }
});
test('资产页展示四个头像、称号和实际升阶进度，仅本人有手册入口', () => {
  const g = start(), p = g.player;
  Object.assign(p, { affinity: [1, 3, 7, 12], title: 2, relics: [2, 1, 3, 4] });
  const before = structuredClone(g.s);
  for (const self of [true, false]) {
    const html = book.titles(p, self);
    assert.equal(html.match(/class="title-portrait"/g)?.length, 4);
    assert.match(html, /已解锁 3\/4/);
    assert.match(html, /霸王龙挚友 · 植食性恐龙领地减租 50%/);
    for (const d of TRAILS) {
      assert.ok(html.includes(d.title));
      assert.ok(!html.includes(d.prize));
    }
    for (const text of ['再得 2 点解锁', '再得 4 点升二阶', '佩戴中 · 二阶', '再得 5 点升三阶', '亲和 12/12', '已满阶'])
      assert.ok(html.includes(text), text);
    assert.equal(html.includes('data-act="adventure"'), self);
  }
  assert.deepEqual(g.s, before);
  p.title = 1;
  assert.doesNotMatch(book.flight(p), /免租/);
  p.affinity[1] = 7;
  assert.match(book.flight(p), /并免租/);
  assert.match(book.journal(g, p, true), /3 \/ 7 \/ 12 点/);
});
test('股市直达页显示净买入，受休市、交易时机和持仓数约束', () => {
  const g = start();
  assert.ok(g.trade(5, 5));
  const render = () => exchange({ ...options, g, p: g.player, operate: true, lot: 10, i: 5 });
  const before = JSON.stringify(g.s),
    html = render();
  assert.equal(JSON.stringify(g.s), before);
  assert.equal(html.match(/data-act="quote:/g)?.length, 6);
  assert.match(html, /全岛净成交 \+5 股/);
  assert.match(html, /卖 5 股/);
  assert.match(html, /\+2.5%/);
  g.s.round = 7;
  assert.match(render(), /今日休市/);
  assert.match(render(), /data-act="trade:5:buy" disabled/);
  g.s.round = 8;
  g.s.phase = 'debt';
  assert.match(render(), /data-act="trade:5:buy" disabled/);
  assert.doesNotMatch(render(), /data-act="trade:5:sell" disabled/);
});
test('坏档不能跳过相遇、伪造乘风次数或请求无界步数', () => {
  const g = pick(5, 5),
    load = () => ParkGame.load(structuredClone(g.s));
  assert.ok(load());
  g.s.remaining = 100000;
  assert.equal(load(), null);
  g.s.remaining = 2;
  g.player.flyWith = 'wind';
  assert.equal(load(), null);
  g.player.flyWith = 'feather';
  assert.equal(load(), null);
  g.player.flyWith = '';
  g.s.phase = 'encounter';
  g.player.pos = PLACES.find((t) => t.stop === 'bond').id;
  g.player.sites = {};
  assert.equal(load(), null);
});
