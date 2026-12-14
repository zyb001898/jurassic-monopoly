import { test } from 'node:test';
import assert from 'node:assert/strict';
import { networkClient, invitationOrigins, socketAddress } from '../jurassic/net-client.js';

test('本机邀请使用网卡地址，局域网和临时 HTTPS 使用访问者当前地址', () => {
  const lan = ['http://192.168.1.6:8798', 'http://10.1.1.6:8798'];
  for (const hostname of ['localhost', '127.0.0.1', '[::1]']) {
    const page = new URL('http://' + hostname + ':8798/index.html?room=123456');
    assert.deepEqual(invitationOrigins(page, lan), lan);
    assert.equal(socketAddress(page), 'ws://' + hostname + ':8798/ws');
    assert.deepEqual(invitationOrigins(page, []), []);
  }
  for (const origin of [...lan, 'https://valley-game.trycloudflare.com']) {
    const url = new URL(origin + '/?room=678123');
    assert.deepEqual(invitationOrigins(url, lan), [origin]);
    assert.equal(socketAddress(url), origin.replace(/^http/, 'ws') + '/ws');
  }
});

// Deliver real JSON messages in a controlled order without opening a network
// connection. Node isolates each test file in its own process.
test('联机客户端隔离凭证、阻止双击，其他玩家的版本更新不提前确认借款', t => {
  let wire;
  const sent = [], receipts = [], messages = [];
  class Socket {
    static OPEN = 1;
    readyState = Socket.OPEN;
    constructor(url) {
      assert.equal(url, 'wss://valley-game.trycloudflare.com/ws');
      wire = this;
    }
    send(text) { sent.push(JSON.parse(text)); }
    deliver(data) { this.onmessage({ data: JSON.stringify(data) }); }
    close() { this.readyState = 3; }
  }
  function memory() {
    const values = new Map();
    return { getItem:k=>values.get(k), setItem:(k,v)=>values.set(k,v), removeItem:k=>values.delete(k) };
  }
  const local = memory(), tab = memory();
  const mocks = {
    localStorage: local, sessionStorage: tab, location: new URL('https://valley-game.trycloudflare.com/'),
    WebSocket: Socket, window: { addEventListener() {} },
  };
  t.after(()=>client.detach());
  for (const [k,v] of Object.entries(mocks)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis,k);
    Object.defineProperty(globalThis,k,{ configurable:true, value:v });
    t.after(() => {
      if (descriptor) Object.defineProperty(globalThis,k,descriptor);
      else delete globalThis[k];
    });
  }
  const client = networkClient({
    snapshot(s, ack) { receipts.push(ack); }, update() {}, exit() {}, message(text) { messages.push(text); },
  });
  client.open();
  wire.deliver({type:'hello',lan:['http://192.168.1.2:8798']});
  client.send({type:'create', name:'小山'});
  const code = '123456';
  const room = {code, seats:[{name:'小山'}], settingsVersion:3};
  const packet = {type:'state',seat:0,room,rev:0,ack:true};
  wire.deliver({type:'session',code,token:'only-for-this-seat'});
  wire.deliver(packet);
  assert.equal(client.props().invite, 'https://valley-game.trycloudflare.com/?room=123456');
  assert.equal(local.getItem('rv.jurassic.net.v1.'+code), 'only-for-this-seat');
  assert.equal(local.getItem('rv.jurassic.v1'), undefined);
  client.send({type:'ready',ready:true});
  assert.equal(sent.at(-1).settingsVersion,3);
  wire.deliver(packet);
  client.send({type:'start'});
  assert.equal(sent.at(-1).settingsVersion,3);
  wire.deliver({...packet,state:{},rev:1});
  const borrow = {action:'bank:borrow', amount:200, term:1};
  assert.ok(client.play(borrow));
  assert.equal(client.play(borrow),false);
  wire.deliver({...packet,state:{},rev:2,ack:false});
  assert.equal(receipts.at(-1),null);
  assert.equal(client.props().busy,true);
  wire.deliver({type:'error',message:'局面已更新'});
  assert.equal(messages.at(-1),'局面已更新');
  assert.equal(client.props().busy,false);
  const deposit = {action:'bank:deposit',amount:100,term:1};
  assert.ok(client.play(deposit));
  assert.equal(sent.at(-1).rev,2);
  wire.deliver({...packet,state:{},rev:3});
  assert.deepEqual(receipts.at(-1),deposit);
  assert.equal(client.play(deposit),false);
  client.detach();
  assert.equal(tab.getItem('rv.jurassic.net.v1.active'),undefined);
  assert.equal(client.props().canResume,true);
  client.open();
  wire.deliver({type:'hello',lan:[]});
  client.send({type:'resume'});
  assert.deepEqual(sent.at(-1), {type:'resume', code, token:'only-for-this-seat'});
  wire.deliver({type:'error',message:'已失效',fatal:true});
  assert.equal(client.props().canResume,false);
});
