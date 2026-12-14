// Offline render probe. Each wall-time sample includes Playwright IPC and a
// synchronising GPU readback. It is a comparison of builds, not native FPS.
import { performance } from 'node:perf_hooks';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { testBrowser } from './test-browser.mjs';
import { qualityKey, qualityChoices } from '../jurassic/isle/quality.js';
const file = resolve(process.argv[2] || 'play/index.html');
const folder = resolve(process.env.DEST || 'output/measure');
const quality = process.env.Q || 'auto';
assert.ok(Object.hasOwn(qualityChoices, quality), 'Q must be auto, cinema or smooth');
const viewport = { width: Number(process.env.W || 1152), height: Number(process.env.H || 720) };
const native = process.env.NATIVE === '1';
const browser = native
  ? await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
  : await testBrowser();
const out = { version: browser.version(), requested: quality, viewport, native, scenes: {} };
try {
  await mkdir(folder, { recursive: true });
  const p = await browser.newPage({
    offline: true,
    viewport,
    deviceScaleFactor: Number(process.env.DPR || 1),
  });
  p.setDefaultTimeout(120000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 320));
  });
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  await p.addInitScript(([k, v]) => localStorage.setItem(k, v), [qualityKey, quality]);
  const start = new Date('2026-12-13T12:00:00Z');
  await p.clock.install({ time: start });
  await p.clock.pauseAt(new Date(+start + 2000));
  await p.goto(pathToFileURL(file).href);
  const step = async (dt) => {
    await p.clock.fastForward(dt);
    assert.deepEqual(errors, []);
  };
  const sync = () =>
    p.evaluate(() => {
      const host = document.getElementById('scene');
      const canvas = host.querySelector('canvas');
      const gl = canvas.getContext('webgl2');
      if (gl.isContextLost()) throw Error('WebGL context lost');
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return {
        camera: host.dataset.camera,
        light: host.dataset.light,
        quality: host.dataset.quality,
        buffer: [canvas.width, canvas.height],
        calls: Number(host.dataset.calls) || undefined,
        triangles: Number(host.dataset.triangles) || undefined,
      };
    });
  const before = performance.now();
  await p.locator('[data-act=roam]').first().click();
  for (let i = 0; i < 6; i++) {
    if (
      (await p.locator('#scene[data-ready="yes"]').count()) &&
      !(await p.locator('#loadingPark').isVisible())
    )
      break;
    await step(32);
  }
  assert.equal(await p.locator('#loadingPark').isVisible(), false);
  const size = await sync();
  out.openMs = Math.round(performance.now() - before);
  out.renderer = await p.evaluate(() => {
    const gl = document.querySelector('#scene canvas').getContext('webgl2');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  });
  console.log(out.renderer, out.openMs + ' ms to first readback', size.buffer);
  const sample = async (name, mode, light) => {
    const times = [];
    let data;
    for (let i = 0; i < 10; i++) {
      const t = performance.now();
      await step(40);
      data = await sync();
      const wall = performance.now() - t;
      assert.equal(data.camera, mode);
      assert.equal(data.light, String(light));
      times.push(Math.round(wall * 10) / 10);
    }
    const sorted = times.toSorted((a, b) => a - b);
    const medianMs = Math.round((sorted[4] + sorted[5]) * 5) / 10;
    out.scenes[name] = { ...data, medianMs, wallMs: times };
    console.log(name, JSON.stringify(out.scenes[name]));
    await p.screenshot({ path: resolve(folder, name + '.jpg'), type: 'jpeg', quality: 94 });
  };
  await step(40);
  await step(40);
  await sample('overview', 'wide', 0);
  await p.locator('#roam [data-day="2"]').click();
  for (let i = 0; i < 5; i++) await step(360);
  await sample('night', 'wide', 2);
  await p.locator('#roam [data-day="0"]').click();
  for (let i = 0; i < 5; i++) await step(360);
  // The next-tile button is hidden in the wide view. The keyboard shortcut
  // is available on both the historical map and the current one.
  await p.keyboard.press('ArrowRight');
  // One deterministic hop from the first animal to the next coastal stop.
  await step(360);
  await step(360);
  await sample('follow', 'travel', 0);
  assert.deepEqual(errors, []);
  await writeFile(resolve(folder, 'measure.json'), JSON.stringify(out, null, 2) + '\n');
} finally {
  await browser.close();
}
