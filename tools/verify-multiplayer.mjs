// Two separate Chrome contexts speak the real WebSocket protocol. No fixture
// endpoints or browser-side debug commands are added to the game.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { testBrowser } from './test-browser.mjs';
import { createServer } from '../multiplayer/server.mjs';
import { ParkGame } from '../jurassic/game.js';
import { EVENTS } from '../jurassic/park.js';

const live = process.env.LIVE;
const out = process.env.DEST || 'output/playwright/' + (live ? 'network-lan' : 'network');
await mkdir(out, {recursive:true});
const server = live ? null : createServer({pace:0.015});
if (server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
}
const root = live || 'http://127.0.0.1:' + server.address().port + '/';
const browser = await testBrowser({flat:!live});
const errors = [];
const clients = [];
const localSave = 'rv.jurassic.v1';
const act = (p, key) => p.locator('[data-act="' + key + '"]:visible').first().click();
const ui = (p, key) => p.locator('[data-net="' + key + '"]').click();
const idle = p => p.locator('.net-status').filter({hasText:'已连接'}).waitFor();
const snap = (p, name) => p.screenshot({path:out+'/'+name+'.jpg', type:'jpeg', quality:92, animations:'disabled'});
const until = async (predicate, title, limit=15000) => {
  const deadline = Date.now()+limit;
  while (!await predicate()) {
    assert.deepEqual(errors, []);
    if (Date.now()>deadline) throw Error(title);
    await wait(25);
  }
};
async function device(url, width=1320, height=870) {
  const ctx = await browser.newContext({viewport:{width,height}, reducedMotion:'reduce'});
  await ctx.addInitScript(({flat,key}) => {
    localStorage.setItem('rv.jurassic.pref.v1',JSON.stringify({sound:false, marketOpen:false, speed:2}));
    if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({untouched:true}));
    if (flat) {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        return type.startsWith('webgl') ? null : get.call(this,type,...args);
      };
    }
  }, {flat:!live, key:localSave});
  const p = await ctx.newPage();
  p.setDefaultTimeout(live ? 35000 : 12000);
  clients.push(p);
  p.on('pageerror',e=>{errors.push(e.message); console.error(e)});
  p.on('websocket',ws=>ws.on('framereceived',({payload})=>{
    const msg=JSON.parse(payload);
    if (msg.type==='error') console.log('Server:',msg.message);
    if (msg.type==='state') p.last=msg;
  }));
  await p.goto(url);
  return p;
}
async function pair(mixed) {
  const a = await device(root);
  await snap(a,'home');
  await act(a,'network');
  await idle(a);
  await a.fill('#netName','小橙');
  await snap(a,'entrance');
  await ui(a,'create');
  const code = await a.innerText('#netRoomCode');
  const link = await a.inputValue('#netInvite');
  assert.equal(new URL(link).search,'?room='+code);
  assert.ok(!link.includes('127.0.0.1') && !link.includes('localhost'));
  assert.ok(await a.locator('.net-qr svg').isVisible());
  if (mixed) {
    await a.selectOption('[data-setting=rounds]','10');
    await idle(a);
    await a.selectOption('[data-setting=count]','3');
    await idle(a);
    await ui(a,'addAI');
    await idle(a);
    await ui(a,'removeAI');
    await idle(a);
    await ui(a,'addAI');
    await idle(a);
  }
  const b = await device(live ? link : mixed ? root+'?room='+code : root,390,844);
  if (!live && !mixed) {
    await act(b,'network');
    await b.fill('#netCode',code);
  }
  await idle(b);
  assert.equal(await b.inputValue('#netCode'),code);
  await b.fill('#netName','小蓝');
  await ui(b,'join');
  await b.locator('#netRoomCode').waitFor();
  assert.ok(await b.locator('[data-setting=count]').isDisabled());
  await b.locator('[data-character=dog]').click();
  await idle(b);
  assert.equal(await b.locator('[data-character=dog]').getAttribute('aria-pressed'),'true');
  await ui(b,'ready');
  await idle(b);
  await ui(b,'ready');
  await idle(b);
  assert.ok(await a.locator('[data-net=start]').isDisabled());
  await ui(b,'ready');
  await idle(b);
  await ui(a,'ready');
  await a.locator('[data-net=start]:enabled').waitFor();
  await snap(a,'room');
  await snap(b,'phone-room');
  const room = server?.rooms.get(code);
  await ui(a,'start');
  for (const [i,p] of [a,b].entries()) {
    await p.locator('#table[data-phase=roll][data-net-seat="'+i+'"]').waitFor();
    await p.locator('#loadingPark').waitFor({state:'hidden'});
    assert.ok(await p.locator('#handoffStage').isHidden());
    assert.equal(await p.locator('#rollPrompt').isVisible(),i===0);
    assert.ok(!Object.hasOwn(p.last.state,'seed'));
    assert.ok(p.last.state.players[1-i].cards.every(k=>k===null));
    assert.ok(p.last.state.players[i].cards.some(Boolean));
  }
  await snap(a,'start');
  await snap(b,'phone-start');
  console.log('PASS create, join, QR, host settings, characters, readiness, private hands');
  return {a,b,room,code};
}
async function leave(p) {
  await act(p,'pause');
  await act(p,'netLeave');
  await act(p,'netQuit');
  await p.locator('#entry').waitFor();
}
async function checkLocal(p) {
  assert.deepEqual(await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),localSave),{untouched:true});
}
async function liveCheck() {
  const {a,b} = await pair(true);
  assert.ok(await a.locator('#scene canvas').count() && await b.locator('#scene canvas').count());
  const detail = await a.locator('#scene').getAttribute('data-detail');
  await b.locator('[data-cam=plus]').click();
  assert.equal(await b.locator('#scene').getAttribute('data-detail'),'near');
  assert.equal(await a.locator('#scene').getAttribute('data-detail'),detail);
  await b.locator('[data-cam=home]').click();
  await b.locator('[data-act="focusPlayer:1"]').first().click();
  await b.locator('.tools [data-act="exchange"]').click();
  await b.locator('.price-plot').hover();
  const price = await b.innerText('.price-tip');
  assert.match(price,/第 1 轮.*¥/);
  await act(a,'roll');
  await until(()=>a.last.state.moveTotal>0 && b.last.rev===a.last.rev,'roll broadcast');
  assert.deepEqual(a.last.state.dice,b.last.state.dice);
  await b.locator('#table[data-net-rev="'+b.last.rev+'"]').waitFor();
  assert.equal(await b.innerText('.price-tip'), price);
  assert.equal(await b.locator('.exchange [data-act^="trade:"]:enabled').count(),0);
  await b.locator('#close').click();
  await act(b,'seat:0');
  await b.locator('.title-collection').waitFor();
  await b.locator('#close').click();
  await act(b,'marketToggle');
  await b.locator('#marketBoard [data-act="exchange"]').click();
  await b.locator('.exchange').waitFor();
  assert.equal(await b.locator('.exchange [data-act^="trade:"]:enabled').count(),0);
  await b.locator('#close').click();
  await b.reload();
  await b.locator('#table[data-net-seat="1"]').waitFor();
  await b.locator('#loadingPark').waitFor({state:'hidden'});
  await checkLocal(b);
  await leave(b);
  await leave(a);
  console.log('PASS live LAN invitation, isolated 3D cameras, roll, assets, read-only market, refresh, leave');
}
async function specials() {
  const {a,b,room,code} = await pair(false);
  // A fresh device with just a shared link must not see an active game.
  const outsider = await device(root+'?room='+code);
  await idle(outsider);
  await outsider.fill('#netName','候补');
  await ui(outsider,'join');
  await outsider.locator('#netError').filter({hasText:'对局已经开始'}).waitFor();
  assert.equal(outsider.last, undefined);
  await ui(outsider,'back');
  assert.ok(await outsider.locator('#dialog').isHidden());
  await outsider.context().close();
  console.log('PASS started room rejects a new device with the invitation');
  const synced = async () => {
    const rev=room.rev;
    for(const p of [a,b]) await p.locator('#table[data-net-rev="'+rev+'"]').waitFor();
    for (const k of ['phase','round','current','ownership','market','dice','visitors']) {
      assert.deepEqual(a.last.state[k],b.last.state[k]);
    }
  };
  const perform = async (p,key) => {
    const rev=room.rev;
    await act(p,key);
    await until(()=>room.rev>rev,'no change after '+key);
    await synced();
  };
  room.game.player.pos=1;
  room.game.land();
  room.publish();
  await synced();
  await perform(a,'skipBuy');
  await perform(a,'bid');
  assert.ok(await a.locator('[data-act=passBid]').isDisabled());
  assert.ok(await b.locator('[data-act=passBid]').isEnabled());
  await snap(b,'auction');
  await perform(b,'passBid');
  assert.equal(room.game.s.ownership[1].player,0);
  room.game.s.players[1].blade=1;
  room.game.s.players[1].guard=1;
  room.game.drawCard('fate',EVENTS.fate.findIndex(c=>c.bad));
  room.publish();
  await synced();
  assert.ok(!Object.hasOwn(a.last.state.draw,'index'));
  assert.equal(await a.locator('[data-act=steal]').count(),0);
  await perform(b,'steal');
  assert.ok(!Object.hasOwn(b.last.state.draw,'index'));
  await b.reload();
  await b.locator('#table[data-phase=reveal][data-net-seat="1"]').waitFor();
  await b.locator('#loadingPark').waitFor({state:'hidden'});
  await perform(b,'flip');
  await perform(b,'guard');
  assert.equal(room.game.s.players[1].guard,0);
  room.game.s.ownership[1].player=1;
  room.game.player.laugh=1;
  room.game.land();
  room.publish();
  await synced();
  const cash=room.game.player.money;
  await perform(a,'laugh');
  assert.equal(room.game.player.money,cash);
  room.game.player.pos=33;
  room.game.land();
  room.game.s.excavation.rocks[1]='skull';
  room.publish();
  await synced();
  assert.ok(!a.last.state.excavation.rocks && !b.last.state.excavation.rocks);
  assert.ok(await b.locator('[data-act="dig:1"]').isDisabled());
  await perform(a,'dig:1');
  await perform(a,'dig:donate');
  assert.equal(b.last.state.players[0].affinity[2],4);
  room.game.player.pos=7;
  room.game.player.bankAccess=true;
  room.publish();
  await synced();
  await act(a,'bankDesk');
  await perform(a,'bank:deposit');
  assert.equal(b.last.state.players[0].deposit,300);
  await a.locator('#close').click();
  await act(a,'manage');
  await perform(a,'trade:1:buy');
  assert.equal(b.last.state.players[0].stocks[1],1);
  await a.locator('#close').click();
  await perform(a,'end');
  const rev=room.rev;
  await b.context().setOffline(true);
  await b.evaluate(() => window.dispatchEvent(new Event('offline')));
  await until(()=>!room.members[1].peer,'disconnected');
  await b.locator('#table[data-net-connected=false]').waitFor();
  await b.context().setOffline(false);
  await until(()=>room.members[1].peer && b.last.room.seats[1].online,'restored');
  await b.locator('#table[data-net-connected=true]').waitFor();
  assert.equal(room.rev,rev);
  await act(b,'pause');
  await act(b,'netBack');
  await act(b,'network');
  await ui(b,'resume');
  await b.locator('#table[data-net-seat="1"]').waitFor();
  await b.locator('#loadingPark').waitFor({state:'hidden'});
  await leave(b);
  assert.equal(room.game.s.players[1].human,false);
  await leave(a);
  await checkLocal(a);
  await checkLocal(b);
  await a.context().close();
  await b.context().close();
  console.log('PASS auction, interception, refresh, guard, laugh, donation, bank, stocks, reconnect, resume and bot replacement');
}
async function complete() {
  const {a,b,room} = await pair(true);
  room.game.s.seed=7481;
  assert.equal(room.game.s.maxRounds,10);
  let moves=0;
  const started=Date.now();
  while(room.game.s.phase!=='finished'){
    assert.deepEqual(errors,[]);
    assert.ok(Date.now()-started < 150000,'timeout at '+room.game.s.phase);
    if(room.timer){await wait(10);continue;}
    const g=room.game, s=g.s, p=[a,b][g.actor.id], rev=room.rev;
    await p.locator('#table[data-net-rev="'+rev+'"]').waitFor();
    if(await p.locator('#dialog').isVisible()) await p.locator('#close').click();
    let key={roll:'roll',end:'end',buy:'buy',auction:'passBid',rent:'pay',estate:'leaveEstate',debt:'settle',
      intercept:'passCard',reveal:'flip',cardEffect:'effect',cable:'stay',branch:'route:'+g.tiles[g.player.pos].next[0],
      encounter:'encounter:care',excavation:!s.excavation?.prize?'dig:0':s.excavation.prize==='skull'?'dig:sell':'dig:done'}[s.phase];
    if(s.phase==='buy' && g.player.money<g.tiles[g.player.pos].price) key='skipBuy';
    if(s.phase==='debt' && g.player.money<s.debt.amount) {
      await act(p,'bankruptcy');
      key='bankrupt';
    }
    assert.ok(key,s.phase);
    await act(p,key);
    await until(()=>room.rev>rev,'unaccepted action '+key+' in '+s.phase);
    moves++;
  }
  for (const p of [a,b]) {
    await p.locator('#table[data-phase=finished]').waitFor();
    await p.locator('.podium').waitFor();
    assert.equal(await p.locator('.result-seat').count(),3);
    await checkLocal(p);
  }
  assert.equal(a.last.rev,b.last.rev);
  assert.deepEqual(a.last.state.ownership,b.last.state.ownership);
  assert.deepEqual(a.last.state.market,b.last.state.market);
  assert.deepEqual(await a.locator('.result-seat > strong').allTextContents(), await b.locator('.result-seat > strong').allTextContents());
  assert.equal(await a.innerText('.podium'), await b.innerText('.podium'));
  await snap(a,'result');
  await b.reload();
  await b.locator('.podium').waitFor();
  const ranking = await b.locator('.result-seat > strong').allTextContents();
  assert.deepEqual(ranking,await a.locator('.result-seat > strong').allTextContents());
  await act(a,'netQuit');
  await a.locator('#entry').waitFor();
  await until(()=>b.last.room.seats[0].left,'other player exit');
  assert.deepEqual(ranking,await b.locator('.result-seat > strong').allTextContents());
  await act(b,'netQuit');
  await b.locator('#entry').waitFor();
  assert.ok(!server.rooms.has(room.code));
  console.log('PASS full game, '+moves+' human actions, '+room.rev+' revisions, '+room.game.s.round+' rounds, equal final ranking, single-player saves unchanged');
}
try {
  if(live) await liveCheck();
  else { await specials(); await complete(); }
  assert.deepEqual(errors,[]);
} catch (e) {
  for (const [i,p] of clients.entries()) if (!p.isClosed()) {
    console.error(i, await p.locator('#table').getAttribute('data-phase'),await p.innerText('#netStatus'));
    await snap(p,'failure-'+i).catch(()=>{});
  }
  throw e;
} finally {
  await browser.close();
  server?.close();
}
