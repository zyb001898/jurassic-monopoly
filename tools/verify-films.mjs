// Validate every decoded frame of the two reference clips, including the
// original game cue timings after AAC encoding and MP4 muxing.
// node tools/verify-films.mjs [cast.mp4] [turn.mp4]
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { KNOCKS, CHIRPS } from '../jurassic/isle/motion.js';
import { bowl, die } from './studio/cues.js';

const [cast = 'docs/全岛实机/旅伴手册.mp4', turn = 'docs/全岛实机/正式局掷骰.mp4'] = process.argv.slice(2);
const decode = (file, args) =>
  execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-xerror', '-i', file, ...args, 'pipe:1'], {
    maxBuffer: 32 * 1024 * 1024,
  });

function check(file, w, h, rate, frames, isTurn = false) {
  const info = JSON.parse(
    execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', file], { encoding: 'utf8' }),
  );
  const v = info.streams.find((s) => s.codec_type === 'video');
  const a = info.streams.find((s) => s.codec_type === 'audio');
  assert.deepEqual(
    [v.codec_name, v.width, v.height, v.avg_frame_rate, Number(v.nb_frames), a?.codec_name],
    ['h264', w, h, rate + '/1', frames, 'aac'],
    file,
  );
  assert.ok(Math.abs(Number(v.duration) - frames / rate) < 1 / rate);
  const pixels = decode(file, [
    '-an',
    '-vf',
    'scale=192:108',
    '-fps_mode',
    'passthrough',
    '-pix_fmt',
    'gray',
    '-f',
    'rawvideo',
  ]);
  const size = 192 * 108;
  assert.equal(pixels.length, frames * size);
  let run = 0,
    longest = 0,
    minMean = 255,
    maxDiff = 0;
  for (let frame = 0; frame < frames; frame++) {
    let sum = 0,
      diff = 0;
    const i = frame * size;
    for (let j = i; j < i + size; j++) {
      sum += pixels[j];
      if (frame) diff += Math.abs(pixels[j] - pixels[j - size]);
    }
    minMean = Math.min(minMean, sum / size);
    assert.ok(sum / size > 10, file + ' dark frame ' + frame);
    run = frame && diff / size < 0.08 ? run + 1 : 0;
    longest = Math.max(longest, run);
    maxDiff = Math.max(maxDiff, diff / size);
  }
  assert.ok(longest < rate / 2, file + ' frozen for ' + longest + ' frames');
  assert.ok(maxDiff > 1, file + ' no motion');
  console.log(file, frames, 'frames, minimum luma', minMean.toFixed(1), 'longest near-repeat', longest);
  const hz = 44100;
  const pcm = decode(file, ['-vn', '-ac', '1', '-ar', String(hz), '-f', 'f32le']);
  assert.ok(Math.abs(pcm.length / 4 / hz - frames / rate) < 0.05);
  if (isTurn) {
    // The throw consists of three closely spaced notes followed by five
    // distinct steps. Locate onsets in the encoded signal, not just metadata.
    const starts = [];
    let last = -hz;
    for (let i = 0; i < pcm.length / 4; i++) {
      if (Math.abs(pcm.readFloatLE(i * 4)) < 0.004) continue;
      if (i - last > hz * 0.2) starts.push(Math.round((1000 * i) / hz));
      last = i;
    }
    console.log('Roll and five step onsets in ms', starts);
    assert.equal(starts.length, 6);
    for (let i = 2; i < starts.length; i++) {
      const spacing = starts[i] - starts[i - 1];
      assert.ok(spacing >= 550 && spacing <= 630, 'Unexpected step interval ' + spacing);
    }
    return;
  }
  for (const [kind, start, notes] of [
    ['bowl', bowl, KNOCKS],
    ['toss', die, CHIRPS],
  ]) {
    const errors = notes.map((note) => {
      const expected = Math.round((start + note) * hz);
      const window = Math.round(hz * 0.05);
      let pos = expected - window;
      while (pos < expected + window && Math.abs(pcm.readFloatLE(4 * pos)) < 0.008) pos++;
      assert.ok(pos < expected + window, 'No ' + kind + ' near ' + (start + note).toFixed(3) + ' s');
      const error = ((pos - expected) * 1000) / hz;
      assert.ok(
        Math.abs(error) < 15,
        kind + ' at ' + (start + note).toFixed(3) + ' s off by ' + error + ' ms',
      );
      return Number(error.toFixed(2));
    });
    console.log(kind, 'onset offsets in ms', errors);
  }
}

check(cast, 1280, 720, 30, 570);
check(turn, 1024, 700, 25, 173, true);
