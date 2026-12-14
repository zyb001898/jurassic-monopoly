// Run one Chromium at a time. Sharing a software GPU between suites can
// make a normal turn look stalled. Each suite opens a fresh offline context.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const source = resolve(process.argv[2] || 'play/index.html');
const folder = resolve(process.env.DEST || 'output/release');
const checks = [
  ['regression', 'verify-jurassic'],
  ['camera', 'verify-camera'],
  ['excavation', 'verify-excavation'],
  ['views', 'check-views'],
  ['casting-flat', 'verify-casting', { FLAT: '1' }],
  ['expeditions-flat', 'verify-expeditions', { FLAT: '1' }],
  ['casting', 'verify-casting'],
  ['performances', 'verify-performances'],
  ['expeditions', 'verify-expeditions', { SIGNS: '1' }],
  ['shows', 'verify-spectacles'],
  ['guide', 'verify-guide'],
  ['save', 'resume-check'],
  ['island', 'verify-island'],
];
const failures = [];
for (const [tag, tool, flags] of checks) {
  console.log('\n--- ' + tag + ' ---');
  const result = spawnSync(process.execPath, ['tools/' + tool + '.mjs', source], {
    stdio: 'inherit',
    env: {
      ...process.env,
      FLAT: '',
      SIGNS: '',
      BADGE: '',
      COAST: '',
      QA_DICE_ENGINE: '',
      QA_BROWSER: 'chromium',
      DEST: resolve(folder, tag),
      QA_ARTIFACTS: resolve(folder, tag),
      ...flags,
    },
  });
  if (result.error) throw result.error;
  if (result.signal) throw Error(tag + ' interrupted by ' + result.signal);
  if (result.status !== 0) failures.push(tag);
}
if (failures.length) throw Error('Failed suites: ' + failures.join(', '));
console.log('\nPASS all ' + checks.length + ' suites. Screenshots in ' + folder);
