import assert from 'node:assert/strict';
import { test } from 'node:test';
import { on, once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import WebSocket from 'ws';
import { createServer } from '../multiplayer/server.mjs';
import { Rooms } from '../multiplayer/rooms.mjs';

function setup(t, pace = 1) {
  const service = new Rooms(pace);
  t.after(() => { for (const room of service.rooms.values()) service.drop(room); });
  const device = () => ({
    send(packet) {
      this.last = structuredClone(packet);
      if (packet.type === 'session') this.session = this.last;
      if (packet.type === 'state') this.snapshot = this.last;
    },
    close() { this.closed = true; },
    request(type, fields = {}, expected = 'state') {
      this.last = null;
      service.receive(this, { type, ...fields });
      assert.equal(this.last?.type, expected, this.last?.message || type);
      if (expected === 'state') assert.equal(this.last.ack, true, type);
      return this.last;
    },
    move(action, expected, rev = this.snapshot.rev) {
      return this.request('action', { rev, op: { action } }, expected);
    },
  });
  const a = device(), b = device();
  a.request('create', { name: '小蓝' });
  const { code } = a.session;
  b.request('join', { name: '小橙', code });
  return { service, device, a, b, code, room: a.room };
}

function start(a, b) {
  for (const p of [a, b]) p.request('ready', { ready: true, settingsVersion: p.snapshot.room.settingsVersion });
  a.request('start', { settingsVersion: a.snapshot.room.settingsVersion });
}

test('两人同时确认同一版设置，准备互不干扰，重复提交相同设置保留准备状态', t => {
  const { a, b, room } = setup(t);
  const first = { ready: true, settingsVersion: a.snapshot.room.settingsVersion };
  const second = { ready: true, settingsVersion: b.snapshot.room.settingsVersion };
  assert.equal(first.settingsVersion, 0);
  a.request('ready', first);
  b.request('ready', second);
  a.request('settings', { settings: { ...a.snapshot.room.settings } });
  a.request('settings', { settings: { count: 1 } }, 'error');
  for (const p of [a, b]) {
    assert.equal(p.snapshot.room.settingsVersion, 0);
    assert.ok(p.snapshot.room.seats.every(m => m.ready));
  }
  a.request('start', { settingsVersion: 0 });
  assert.ok(room.game);
});

test('修改设置后拒绝过期或缺失版本的准备、取消准备和开局请求', t => {
  const { a, b, room } = setup(t);
  const old = { settingsVersion: a.snapshot.room.settingsVersion };
  b.request('ready', { ready: true, ...old });
  a.request('settings', { settings: { rounds: 10, startMoney: 6400 } });
  const current = { settingsVersion: b.snapshot.room.settingsVersion };
  assert.equal(current.settingsVersion, old.settingsVersion + 1);
  assert.deepEqual(a.snapshot.room, b.snapshot.room);
  b.request('ready', { ready: true, ...old }, 'error');
  b.request('ready', { ready: true }, 'error');
  assert.ok(room.members.every(m => !m.ready));
  for (const p of [a, b]) p.request('ready', { ready: true, ...current });
  b.request('ready', { ready: false, ...old }, 'error');
  assert.ok(room.members.every(m => m.ready));
  a.request('start', old, 'error');
  a.request('start', {}, 'error');
  assert.equal(room.game, null);
  a.request('start', current);
  assert.equal(room.game.s.maxRounds, 10);
});

test('好友房间校验设置、角色和准备，扩缩席位后本人凭证跟随新座位', t => {
  const { device, a, b, code, room } = setup(t);
  assert.match(code, /^\d{6}$/);
  assert.notEqual(a.session.token, b.session.token);
  assert.ok(!JSON.stringify(b.snapshot).includes(a.session.token));
  b.request('settings', { settings: { count: 5 } }, 'error');
  b.request('profile', { name: '<script>' }, 'error');
  b.request('profile', { character: 'frog' }, 'error');
  for (const settings of [{ count: 7 }, { ai: 1 }, { rounds: 5 }, { startMoney: -1 }, { seed: 20 }])
    a.request('settings', { settings }, 'error');
  a.request('settings', { settings: { count: 6, ai: 2, rounds: 10, difficulty: 'hard', startMoney: 6400, goal: 15000 } });
  const slots = a.snapshot.room.seats;
  a.request('settings', { settings: { randomStart: true } });
  assert.deepEqual(a.snapshot.room.seats, slots);
  a.request('settings', { settings: { randomStart: false } });
  const c = device();
  c.request('join', { code, name: '小蓝' }, 'error');
  c.request('join', { code, name: '小绿' });
  const botIndex = c.snapshot.room.seats.findIndex(m => m && !m.human);
  const chosen = c.snapshot.room.seats[botIndex].character;
  const settingsVersion = c.snapshot.room.settingsVersion;
  c.request('ready', { ready: true, settingsVersion });
  c.request('profile', { character: chosen, name: '小白' });
  assert.equal(c.snapshot.room.seats[c.snapshot.seat].ready, false);
  assert.equal(c.snapshot.room.seats[c.snapshot.seat].character, chosen);
  assert.equal(c.snapshot.room.seats[botIndex].name.startsWith('电脑'), true);
  assert.notEqual(c.snapshot.room.seats[botIndex].character, chosen);
  a.request('start', { settingsVersion }, 'error');
  a.request('ready', { ready: true, settingsVersion });
  b.request('leave', {}, 'left');
  a.request('settings', { settings: { count: 2, ai: 0 } });
  assert.equal(c.snapshot.seat, 1);
  assert.equal(c.snapshot.room.seats[0].ready, false);
  c.request('start', { settingsVersion: c.snapshot.room.settingsVersion }, 'error');
  start(a, c);
  assert.equal(room.game.s.maxRounds, 10);
  assert.equal(room.game.s.players[1].difficulty, 'hard');
  assert.equal(room.game.s.players[1].money, 6400);
  assert.equal(room.game.goal(), 15000);
  assert.equal(room.game.s.handoff, null);
  device().request('join', { code, name: '小红' }, 'error');
  a.request('settings', { settings: { count: 3 } }, 'error');
  c.request('profile', { character: 'dog' }, 'error');
});

test('掉线不丢席位，恢复顶替旧连接，断线房主转移，显式退出和超时会注销凭证', t => {
  const { a, b, service, room, code, device } = setup(t);
  const token = b.session.token;
  const other = device();
  assert.equal(other.request('resume', { code, token: 'bad' }, 'error').fatal, true);
  other.request('resume', { code, token });
  assert.ok(b.closed);
  assert.equal(b.last.type, 'replaced');
  assert.equal(other.snapshot.seat, 1);
  room.disconnect(a);
  assert.equal(other.snapshot.ack, false);
  assert.ok(other.snapshot.room.seats[0].offlineSince);
  other.request('replace', { seat: 0 }, 'error');
  service.sweep(Date.now() + 61_000);
  assert.equal(other.snapshot.ack, false);
  assert.equal(other.snapshot.room.host, 1);
  room.members[0].offlineSince -= 61_000;
  other.request('replace', { seat: 0 });
  assert.equal(other.snapshot.room.seats[0], null);
  a.request('resume', { code, token: a.session.token }, 'error');
  a.request('join', { code, name: '小蓝' });
  other.request('leave', {}, 'left');
  assert.equal(a.snapshot.room.host, 0);
  other.request('resume', { code, token }, 'error');
  room.disconnect(a);
  service.sweep(Date.now() + 3_600_000);
  assert.equal(service.rooms.size, 1);
  service.sweep(Date.now() + 7_201_000);
  assert.equal(service.rooms.size, 0);
});

test('他人先退出导致版本变化不能误确认待处理动作，自动推进也不确认', async t => {
  const { a, b, room } = setup(t, 0);
  start(a, b);
  const pending = { rev: a.snapshot.rev, op: { action: 'roll' } };
  b.request('leave', {}, 'left');
  assert.equal(a.snapshot.rev, pending.rev + 1);
  assert.equal(a.snapshot.ack, false);
  a.request('action', pending, 'error');
  assert.equal(room.game.s.phase, 'roll');
  assert.equal(a.snapshot.ack, false);
  room.game.player.forced = 1;
  a.move('roll');
  assert.equal(a.snapshot.ack, true);
  for (let n = 0; n < 20 && room.timer; n++) await sleep(2);
  assert.equal(a.snapshot.state.phase, 'buy');
  assert.equal(a.snapshot.ack, false);
});

test('服务器按实际响应者处理竞拍、截牌、租金，拒绝重发和越席操作', t => {
  const { a, b, room, device, code } = setup(t);
  b.request('profile', { character: 'dog' });
  start(a, b);
  room.game.player.pos = 1;
  room.game.land();
  room.publish();
  b.move('skipBuy', 'error');
  a.move('skipBuy');
  const old = room.rev;
  a.move('bid');
  a.move('bid', 'error', old);
  assert.equal(room.rev, old + 1);
  assert.equal(room.game.actor.id, 1);
  assert.equal(room.game.s.current, 0);
  a.move('passBid', 'error');
  b.move('passBid');
  assert.equal(a.snapshot.state.ownership[1].player, 0);
  room.game.s.players[1].blade = 1;
  room.game.drawCard('fate', 0);
  room.publish();
  assert.ok(!Object.hasOwn(b.snapshot.state.draw, 'index'));
  a.move('steal', 'error');
  b.move('steal');
  room.disconnect(b);
  const rev = room.rev;
  const next = device();
  next.request('resume', { code, token: b.session.token });
  assert.equal(room.rev, rev);
  assert.equal(next.snapshot.state.draw.holder, 1);
  next.move('flip');
  assert.equal(a.snapshot.state.draw.index, 0);
  next.move('effect');
  room.game.s.ownership[1].player = 1;
  room.game.land();
  room.publish();
  const cash = room.game.player.money;
  next.move('pay', 'error');
  a.move('laugh');
  assert.equal(room.game.player.money, cash);
  a.move('end');
  assert.equal(room.game.s.handoff, null);
  assert.equal(next.snapshot.state.current, 1);
  next.request('leave', {}, 'left');
  assert.equal(room.game.actor.human, false);
  assert.ok(room.timer);
  next.request('resume', { code, token: b.session.token }, 'error');
});

test('两台设备与电脑走完十轮，公开进度、结算和刷新后结果一致', async t => {
  const { a, b, room, device, code } = setup(t, 0);
  a.request('settings', { settings: { count: 3, ai: 1, rounds: 10 } });
  start(a, b);
  room.game.s.seed = 7481;
  for (let i = 0; room.game.s.phase !== 'finished'; i++) {
    assert.ok(i < 1000);
    if (room.timer) { await sleep(2); continue; }
    const g = room.game;
    const s = g.s;
    assert.ok(g.actor.human);
    const op = {
      roll: 'roll', end: 'end', buy: 'buy', auction: 'passBid', rent: 'pay', estate: 'leaveEstate',
      debt: 'bankrupt', intercept: 'passCard', reveal: 'flip', cardEffect: 'effect',
      cable: 'stay', branch: 'route:' + g.tiles[g.player.pos].next[0], encounter: 'encounter:care',
      excavation: !s.excavation?.prize ? 'dig:0' : s.excavation.prize === 'skull' ? 'dig:sell' : 'dig:done',
    }[s.phase];
    const actor = [a, b][g.actor.id];
    if (s.phase === 'buy' && g.player.money < g.tiles[g.player.pos].price) actor.move('skipBuy');
    else actor.move(op);
    assert.equal(a.snapshot.rev, b.snapshot.rev);
    assert.equal(a.snapshot.state.handoff, null);
    for (const key of ['round', 'current', 'phase', 'dice', 'market', 'ownership'])
      assert.deepEqual(a.snapshot.state[key], b.snapshot.state[key]);
  }
  assert.equal(room.game.s.round, 10);
  assert.equal(a.snapshot.state.winner, b.snapshot.state.winner);
  room.disconnect(a);
  const reload = device();
  reload.request('resume', { code, token: a.session.token });
  assert.deepEqual(reload.snapshot.state, a.snapshot.state);
  reload.move('roll', 'error');
  reload.request('leave', {}, 'left');
  assert.equal(b.snapshot.room.seats[0].name, '小蓝');
  assert.equal(b.snapshot.room.seats[0].left, true);
  reload.request('resume', { code, token: a.session.token }, 'error');
  reload.request('resume', { code, token: null }, 'error');
  b.request('leave', {}, 'left');
  assert.equal(room.directory.rooms.size, 0);
});

// Sandboxed unit-test runners may forbid all listeners. The wire test still
// runs under a normal npm test, and always binds a random loopback port.
test('同端口 HTTP 与 WebSocket 只提供游戏及同源联机，支持隧道 Host，拒绝开发文件', async t => {
  const server = createServer({ pace: 100 });
  server.listen(0, '127.0.0.1');
  try { await once(server, 'listening'); }
  catch (error) {
    if (error.code === 'EPERM') return t.skip('当前环境禁止监听本机端口');
    throw error;
  }
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const url = base.replace('http:', 'ws:') + '/ws';
  for (const path of ['/HANDOFF.md', '/.git/config', '/multiplayer/server.mjs', '/index.html/foo', '/jurassic/game.js', '/ws'])
    assert.equal((await fetch(base + path)).status, 404);
  assert.equal((await fetch(base + '/?room=123456', { method: 'HEAD' })).status, 200);
  assert.equal((await fetch(base, { method: 'POST' })).status, 405);
  const denied = new WebSocket(url, { origin: 'https://example.org' });
  await assert.rejects(once(denied, 'open'), /403/);
  const tunnel = 'friendly-valley.trycloudflare.com';
  async function connect(options) {
    const ws = new WebSocket(url, options);
    const events = on(ws, 'message', { close: ['close'] });
    const read = async () => JSON.parse((await events.next()).value[0].toString());
    const send = body => ws.send(JSON.stringify(body));
    const hello = await read();
    assert.equal(hello.type, 'hello');
    if (options.headers) assert.deepEqual(hello.lan, []);
    send({ type: 'ping' });
    assert.equal((await read()).type, 'pong');
    ws.send('{bad json');
    assert.equal((await read()).type, 'error');
    return { send, read };
  }
  const a = await connect({ origin: base });
  const b = await connect({ origin: 'https://' + tunnel, headers: { Host: tunnel } });
  a.send({ type: 'create', name: '河谷' });
  const { code, token } = await a.read();
  assert.equal((await a.read()).seat, 0);
  b.send({ type: 'join', name: '海岸', code });
  const guest = await b.read();
  assert.ok(guest.token && guest.token !== token);
  const both = async issuer => {
    const [first, second] = await Promise.all([a.read(), b.read()]);
    assert.equal(first.type, 'state');
    assert.equal(second.type, 'state');
    assert.deepEqual(first.room, second.room);
    assert.equal(first.rev, second.rev);
    assert.equal(first.ack, issuer === a);
    assert.equal(second.ack, issuer === b);
    assert.ok(!JSON.stringify(first).includes(guest.token));
    assert.ok(!JSON.stringify(second).includes(token));
    return first;
  };
  const { settingsVersion } = (await both(b)).room;
  for (const client of [a, b]) {
    client.send({ type: 'ready', ready: true, settingsVersion });
    await both(client);
  }
  a.send({ type: 'start', settingsVersion });
  const initial = await both(a);
  const roll = { type: 'action', rev: initial.rev, op: { action: 'roll' } };
  b.send(roll);
  assert.equal((await b.read()).type, 'error');
  a.send(roll);
  a.send(roll);
  const moved = await both(a);
  assert.equal(moved.rev, initial.rev + 1);
  assert.ok(['moving', 'departure'].includes(moved.state.phase));
  assert.equal((await a.read()).type, 'error');
});
