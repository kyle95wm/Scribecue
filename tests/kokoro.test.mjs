import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chunks, joinReading, MOST_AT_ONCE, CHECK_TEXT } from '../app/js/kokoro-engine.js';
import { readWav, kokoroVoiceList, kokoroFastEnough, kokoroTenSeconds, KOKORO_MIN_SPEED, missingVoiceAdvice } from '../app/js/tts.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('a block is read in one go, unless it’s too long for Kokoro', () => {
  assert.deepEqual(chunks('She turns away.'), ['She turns away.']);
  const sentence = 'The old man lifts a half-finished violin to the window and squints along its neck. ';
  const long = sentence.repeat(12).trim();
  const parts = chunks(long);
  assert.ok(parts.length > 1);
  for (const p of parts) assert.ok(p.length <= MOST_AT_ONCE, p.length);
  // Split between sentences, with nothing lost.
  for (const p of parts) assert.match(p, /\.$/);
  assert.equal(parts.join(' '), long);
});

test('a sentence longer than Kokoro reads at once is split between words', () => {
  const one = `${'word '.repeat(150).trim()}.`;
  const parts = chunks(one);
  assert.ok(parts.length > 1);
  for (const p of parts) assert.ok(p.length <= MOST_AT_ONCE && /^word/.test(p), p);
  assert.equal(parts.join(' '), one);
});

test('readings made in the browser are WAV files read like the container’s', async () => {
  const a = Float32Array.from({ length: 2400 }, (_, i) => 0.5 * Math.sin(i / 10));
  const b = Float32Array.from({ length: 1200 }, () => 2); // too loud: clipped, not wrapped round
  const r = joinReading([a, b], 24000);
  assert.ok(Math.abs(r.secs - 0.15) < 1e-9);
  const w = readWav(await r.wav());
  assert.equal(w.rate, 24000);
  assert.equal(w.channels, 1);
  assert.equal(w.samples.length, 3600);
  assert.equal(w.samples[3599], 32767);
});

test('a reading with no sound in it is an error, not a block timed to silence', () => {
  // Kokoro at half precision gives NaN for some blocks.
  assert.throws(() => joinReading([new Float32Array([0.1, NaN, 0.2])], 24000), /no sound/);
});

test('Kokoro is offered only where it reads fast enough', () => {
  assert.equal(KOKORO_MIN_SPEED, 2);
  assert.ok(kokoroFastEnough(5.6));
  assert.ok(kokoroFastEnough(2));
  assert.ok(!kokoroFastEnough(1.9));
  assert.ok(!kokoroFastEnough(null));
  assert.equal(kokoroTenSeconds(5.6), '1.8');
  assert.equal(kokoroTenSeconds(1.25), '8');
  assert.ok(CHECK_TEXT.split(' ').length > 15, 'long enough to time');
});

test('the web version’s Kokoro files are fetched and checked like Whisper’s', () => {
  const pages = read('../.github/workflows/pages.yml');
  assert.match(pages, /scripts\/web-kokoro\.sh _site/);
  const script = read('../scripts/web-kokoro.sh');
  for (const f of ['transformers.min.js', 'ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm', 'phonemizer.js', 'kokoro.js']) {
    assert.match(script, new RegExp(`check "\\$out/${f.replace(/\./g, '\\.')}" [0-9a-f]{64}`), f);
  }
  for (const f of ['config.json', 'tokenizer.json', 'tokenizer_config.json', 'model.onnx', 'model.onnx_data', 'model.onnx_data_3']) {
    assert.match(script, new RegExp(`^${f.replace(/\./g, '\\.')} [0-9a-f]{64}$`, 'm'), f);
  }
  // The model stays on Hugging Face, at a fixed revision, so it can't change under a release.
  assert.match(script, /^MODEL_FILES_REV=[0-9a-f]{40}$/m);
  // The weights go in files of up to 90 MB, loaded as external data, which takes less memory.
  const model = read('../scripts/kokoro-model.sh');
  assert.match(model, /LIMIT = 90 \* 1024 \* 1024/);
  assert.match(model, /^ONNX=onnx==[\d.]+$/m);
  assert.match(read('../app/js/kokoro-worker.js'), /use_external_data_format: dataFiles/);
  // The whole model, not half precision, which reads some blocks as silence.
  assert.doesNotMatch(model, /fp16\.onnx/);
  assert.match(read('../app/js/kokoro-worker.js'), /dtype: 'fp32', device: 'webgpu'/);
});

test('the web version offers Kokoro’s English voices, under the names the Docker version uses', () => {
  const script = read('../scripts/web-kokoro.sh');
  const ids = script.match(/^VOICES="\n([\s\S]*?)\n"/m)[1].split('\n').map((l) => l.split(' '));
  assert.equal(ids.length, 28);
  for (const [id, sum] of ids) assert.match(sum, /^[0-9a-f]{64}$/, id);
  assert.equal(ids[0][0], 'af_heart');
  const voices = kokoroVoiceList({ voices: ids.map(([id]) => id) });
  assert.equal(voices.length, 28);
  assert.ok(voices.every((v) => ['en-US', 'en-GB'].includes(v.lang)));
  assert.ok(voices.some((v) => v.voiceURI === 'kokoro:bf_emma'));
});

test('a missing Kokoro voice says where to get it, in either version', () => {
  assert.match(missingVoiceAdvice('kokoro:af_heart', { hosted: true }), /Download Kokoro in Settings/);
  assert.match(missingVoiceAdvice('kokoro:af_heart', { hosted: false }), /INSTALL\.md/);
});
