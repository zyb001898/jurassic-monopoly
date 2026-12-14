import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, webkit, firefox } from 'playwright';

// A consistent offline rehearsal on all the machines that run our checks.
// WebKit and Firefox use their native backends, never Chromium switches.
export function testBrowser({ flat = false, engine = process.env.QA_BROWSER || 'chromium' } = {}) {
  if (engine === 'webkit') return webkit.launch({ executablePath: process.env.WEBKIT_PATH || undefined });
  if (engine === 'firefox') return firefox.launch();
  if (engine !== 'chromium') throw Error('Unknown QA browser: ' + engine);
  return chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: flat
      ? ['--disable-gpu']
      : process.env.QA_NATIVE === '1'
        ? []
        : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-gpu-compositing'],
  });
}

function screenSamples(page, image, mime) {
  return page.evaluate(
    async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const mini = document.createElement('canvas');
      mini.width = 32;
      mini.height = 20;
      const ctx = mini.getContext('2d');
      ctx.drawImage(img, 0, 0, 32, 20);
      // Leave out the camera controls along the bottom edge.
      return [...ctx.getImageData(1, 1, 30, 16).data].filter((_, i) => i % 4 !== 3);
    },
    'data:image/' + mime + ';base64,' + image.toString('base64'),
  );
}

// Check what a player actually sees on the first exposed frame. In WPE
// the canvas can be black for one frame even when data-ready is already set.
export async function assertFirstPaint(page) {
  assert.ok(await page.locator('#loadingPark').isHidden());
  const scene = await page.locator('#scene canvas').first().boundingBox();
  assert.ok(scene && scene.width > 0 && scene.height > 0);
  const clip = {
    x: scene.x + scene.width * 0.28,
    y: scene.y + scene.height * 0.3,
    width: scene.width * 0.44,
    height: scene.height * 0.4,
  };
  const shot = await page.screenshot({ clip, type: 'png', timeout: 90000 });
  const rgb = await screenSamples(page, shot, 'png');
  const lit = rgb.filter((v) => v > 20).length / rgb.length;
  assert.ok(
    lit > 0.55 && Math.max(...rgb) - Math.min(...rgb) > 40,
    'First visible island frame is blank (' + Math.round(100 * lit) + '% lit)',
  );
}

// Read back the game's own PNG at a paused clock. The exported render also
// gives the compositor a chance to present the new texture on headless WPE.
// Compare both views away from the two camera controls before leaving photo mode.
export async function tourPostcard(page, stem, file = stem + '.png', title) {
  await page.keyboard.press('p');
  const hud = page.locator('#roam #photos');
  assert.ok(await hud.isVisible());
  const [download] = await Promise.all([page.waitForEvent('download'), hud.locator('#save').click()]);
  if (title) assert.equal(download.suggestedFilename(), '河谷大富翁-' + title + '.png');
  await download.saveAs(file);
  const png = await readFile(file);
  assert.equal(png.readUInt32BE(0), 0x89504e47);
  assert.ok(png.readUInt32BE(16) > 640 && png.length > 100000);
  const reference = await screenSamples(page, png, 'png');
  assert.ok(Math.max(...reference) - Math.min(...reference) > 60, file + ' blank PNG');
  let diff;
  for (let attempt = 0; attempt < 4; attempt++) {
    const shot = await page.screenshot({
      path: stem + '.jpg',
      type: 'jpeg',
      quality: 96,
      timeout: 90000,
    });
    const screen = await screenSamples(page, shot, 'jpeg');
    diff = screen.reduce((sum, v, i) => sum + Math.abs(v - reference[i]), 0) / screen.length;
    if (diff < 16) break;
  }
  assert.ok(diff < 16, file + ' view differs from photo by ' + diff.toFixed(1));
  await page.keyboard.press('p');
  assert.ok(await hud.isHidden());
  return diff;
}
