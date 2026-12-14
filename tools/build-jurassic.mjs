import { build } from 'esbuild';
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, resolve, relative } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const src = join(root, 'jurassic');
const { version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const art = {};
for (const name of await readdir(join(src, 'portraits'))) {
  if (name.endsWith('.webp'))
    art[name.slice(0, -5)] =
      'data:image/webp;base64,' + (await readFile(join(src, 'portraits', name))).toString('base64');
}
art.pass = 'data:image/webp;base64,' + (await readFile(join(src, 'pass.webp'))).toString('base64');
art.cover = 'data:image/webp;base64,' + (await readFile(join(src, 'cover.webp'))).toString('base64');
art.backdrop = 'data:image/webp;base64,' + (await readFile(join(src, 'backdrop.webp'))).toString('base64');
// WebGL renders of the fourteen in-game animals, shared by the trail book and the map.
art.animals = {};
for (const name of await readdir(join(src, 'field'))) {
  if (name.endsWith('.webp'))
    art.animals[name.slice(0, -5)] =
      'data:image/webp;base64,' + (await readFile(join(src, 'field', name))).toString('base64');
}
// Card illustrations: chance-0…, fate-0…, item-<cardKey>.
art.cards = {};
for (const name of await readdir(join(src, 'cards'))) {
  if (name.endsWith('.webp'))
    art.cards[name.slice(0, -5)] =
      'data:image/webp;base64,' + (await readFile(join(src, 'cards', name))).toString('base64');
}
const result = await build({
  entryPoints: [join(src, 'ui.js')],
  bundle: true,
  minify: true,
  loader: { '.css': 'text', '.html': 'text', '.glb': 'binary' },
  format: 'iife',
  platform: 'browser',
  target: 'es2021',
  tsconfigRaw: { compilerOptions: { alwaysStrict: true, useDefineForClassFields: true } },
  write: false,
  legalComments: 'inline',
  define: { __ART__: JSON.stringify(art), __VERSION__: JSON.stringify(version) },
});
const css = (
    await Promise.all(['style.css', 'journey.css', 'excavation.css', 'net-lobby.css', 'net-play.css'].map((p) => readFile(join(src, p), 'utf8')))
  ).join('\n'),
  template = await readFile(join(src, 'index.html'), 'utf8');
const notices = await Promise.all(
  ['LICENSE', 'dist/vendor/THREE-LICENSE.txt', 'jurassic/QR-LICENSE.txt'].map((p) => readFile(join(root, p), 'utf8')),
);
const html = template
  .replace('/*__STYLE__*/', () => css)
  .replace('/*__BUNDLE__*/', () => result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
  .replace(
    '</body>',
    () => '<script type="text/plain" id="licenses">' + notices.join('\n\n') + '</script></body>',
  );
const dest = process.argv[2] ? resolve(root, process.argv[2]) : join(root, '..', '离线试玩');
await mkdir(dest, { recursive: true });
await writeFile(join(dest, 'index.html'), html);
console.log(
  relative(root, join(dest, 'index.html')) +
    ' · ' +
    (Buffer.byteLength(html) / 1048576).toFixed(2) +
    ' MiB',
);
