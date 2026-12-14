// Exercise the bundled file without a server. The stock chart has to work
// with a pointer, a keyboard and a touchscreen independently of the map ticker.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ParkGame } from '../jurassic/game.js';
import { testBrowser } from './test-browser.mjs';

const folder = process.env.DEST || 'output/playwright/exchange';
await mkdir(folder, { recursive: true });
const url = pathToFileURL(resolve(process.argv[2] || 'play/index.html')).href;
const browser = await testBrowser();
const errors = [];
try {
  const page = await browser.newPage({
    offline: true, hasTouch: true, reducedMotion: 'reduce', viewport: { width: 1360, height: 860 },
  });
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
  const $ = selector => page.locator(selector);
  const photo = tag => page.screenshot({ path: folder + '/' + tag + '.jpg', type:'jpeg', quality:94 });
  const shortcut = $('.tools [data-act="exchange"]');
  const graph = $('.price-plot'), tip = $('.price-tip');
  const game = ParkGame.start({characters:['frog','dog'],humans:[true,false],seed:187});
  const prices = [135,123,113,131,144,144,167,201,238,244,261,274];
  const m = game.s.market[0];
  game.s.round = 16;
  Object.assign(m, { history:[103,114,134,125,...prices], price:274, previous:261 });
  const level = game.s.market[1];
  level.history = Array(6).fill(level.price);
  await page.goto(url);
  await $('#entry [data-act="start"]').waitFor();
  assert.ok(await $('#entry [data-act="network"]').isVisible());
  assert.ok(await $('.cover-art').evaluate(el => getComputedStyle(el).backgroundImage !== 'none'));
  await photo('offline-home');
  await page.evaluate(state => {
    localStorage.setItem('rv.jurassic.v1', JSON.stringify(state));
    localStorage.setItem('rv.jurassic.pref.v1', JSON.stringify({sound:false, marketOpen:false}));
  },game.s);
  await page.reload();
  await $('[data-act="resume"]').click();
  await $('#loadingPark').waitFor({state:'hidden'});
  await shortcut.waitFor();
  await photo('shortcut');
  const open = async () => {
    assert.equal(await $('#marketBoard .tk-rows').count(), 0);
    await shortcut.click();
    await graph.waitFor();
    assert.equal(await $('.exchange .listing').count(), 6);
  };
  const check = async (round, price) => {
    assert.equal(await tip.innerText(), '第 '+round+' 轮 ¥'+price);
    assert.equal(await graph.getAttribute('aria-valuenow'), String(round));
    const t = await tip.boundingBox(), g = await graph.boundingBox();
    assert.ok(t.x >= g.x-1 && t.x+t.width <= g.x+g.width+1, 'price tooltip overflow');
  };
  await open();
  assert.equal(await graph.locator('circle').count(), 12);
  const box = await graph.boundingBox();
  for (const index of [0,11,5,7]) {
    await page.mouse.move(box.x + 2 + (box.width-4) * index / 11,box.y + 3);
    await check(index+5,prices[index]);
  }
  await photo('hover');
  await page.mouse.move(2,2);
  assert.ok(await tip.isHidden());
  await graph.focus();
  await page.keyboard.press('Home');
  await check(5,135);
  await page.keyboard.press('ArrowRight');
  await check(6,123);
  await page.keyboard.press('End');
  await check(16,274);
  for (const [i,n] of [[1,6],[2,1]]) {
    await $('.exchange [data-act="quote:'+i+'"]').click();
    assert.equal(await graph.locator('circle').count(), n);
    await graph.hover({position:{x:2,y:10}});
    await check(17-n,game.s.market[i].price);
  }
  await $('.exchange [data-act="quote:0"]').click();
  await $('#close').click();
  for (const [width,height] of [[390,844],[812,375],[320,640]]) {
    await page.setViewportSize({width,height});
    await open();
    await graph.scrollIntoViewIfNeeded();
    const r = await graph.boundingBox();
    for (const index of [0,11,4]) {
      await page.touchscreen.tap(r.x + 2 + (r.width-4) * index / 11, r.y + r.height/2);
      await check(index+5,prices[index]);
    }
    await photo('tap-'+width);
    await $('#close').click();
    assert.ok(await $('.turnbar').evaluate(el=>el.scrollWidth <= el.clientWidth+1));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS offline cover, stock shortcut, hover/tap, keyboard, 12 rounds, flat prices, one quote, small screens');
} finally {
  await browser.close();
}
