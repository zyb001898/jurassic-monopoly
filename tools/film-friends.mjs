// node tools/film-friends.mjs [output file]  (set PROOFS=1 to check framing)
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const fps = Number(process.env.FPS || 30),
  width = Number(process.env.W || 1280);
const target = resolve(process.argv[2] || 'output/studio/旅伴手册.mp4');
const seconds = 19;
const dir = dirname(target);
await mkdir(dir, { recursive: true });
const bundle = await build({
  entryPoints: ['tools/studio/reel.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2021',
});
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-gpu-compositing'],
});

try {
  const page = await browser.newPage({ offline: true, viewport: { width, height: (width * 9) / 16 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.stack));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-1000));
  });
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  assert.deepEqual(errors, []);
  const start = Date.now();
  console.log(
    'Size',
    width,
    'fps',
    fps,
    'height ranges',
    await page.evaluate((w) => window.createStage(w), width),
  );
  // A deliberate fade to cream may compress to a few kilobytes. Validate
  // the actual draw and JPEG markers instead of assuming a minimum bitrate.
  const complete = (b) =>
    b?.length > 4 && b.readUInt16BE(0) === 0xffd8 && b.readUInt16BE(b.length - 2) === 0xffd9;
  async function capture(t) {
    const b = Buffer.from(await page.evaluate((a) => window.frameAt(a), [t, seconds]), 'base64');
    assert.deepEqual(errors, []);
    assert.ok(complete(b), 'Incomplete frame at ' + t);
    return b;
  }
  if (process.env.PROOFS) {
    for (const t of [0.03, 2.411, 5.75, 7.88, 9.2, 9.767, 11.596, 14.9, 16.632]) {
      await writeFile(resolve(dir, 'cast-' + t + '.jpg'), await capture(t));
      console.log(t, Date.now() - start);
    }
  } else {
    const pcm = Buffer.from(await page.evaluate((n) => window.soundtrack(n), seconds), 'base64');
    assert.equal(pcm.length, seconds * 44100 * 4);
    const hash = createHash('sha256')
      .update(bundle.outputFiles[0].contents)
      .update(JSON.stringify([width, fps, seconds]))
      .digest('hex')
      .slice(0, 14);
    const frames = resolve('output', 'reel-' + hash);
    await mkdir(frames, { recursive: true });
    const soundtrack = resolve(frames, 'music.f32le');
    await writeFile(soundtrack, pcm);
    for (let i = 0; i < seconds * fps; i++) {
      const file = resolve(frames, String(i).padStart(4, '0') + '.jpg');
      const cached = await readFile(file).catch((e) => {
        if (e.code !== 'ENOENT') throw e;
      });
      if (!complete(cached)) await writeFile(file, await capture(i / fps));
      if (i % fps === 0)
        console.log(i + '/' + seconds * fps, ((Date.now() - start) / 1000).toFixed(1) + 's');
    }
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-nostdin',
      '-y',
      '-framerate',
      String(fps),
      '-i',
      resolve(frames, '%04d.jpg'),
      '-f',
      'f32le',
      '-ar',
      '44100',
      '-ac',
      '1',
      '-i',
      soundtrack,
      '-filter:a',
      'volume=1.3',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-threads',
      '3',
      '-crf',
      '16',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      target,
    ]);
    console.log(target);
  }
} finally {
  await browser.close();
}
