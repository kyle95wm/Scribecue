import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { getFile, checkFile } from '../app/js/voicefiles.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const sha256 = createHash('sha256').update('a voice').digest('hex');
const from = { 'v.onnx': { url: 'https://huggingface.co/v.onnx', sha256 } };
async function asked(t, answer, ...args) {
  const calls = [], real = globalThis.fetch;
  t.after(() => { globalThis.fetch = real; });
  globalThis.fetch = async (...a) => { calls.push(a); return answer(); };
  return { r: await getFile(...args), calls };
}

test('a listed voice file comes from Hugging Face, without saying which page asked', async (t) => {
  const { calls: [[url, opts]] } = await asked(t, () => new Response('a voice'), 'v.onnx', 'https://site/v.onnx', from);
  assert.equal(url, from['v.onnx'].url);
  assert.equal(opts.referrerPolicy, 'no-referrer');
  assert.equal(opts.credentials, 'omit');
});

test('any other file, or a list from before the move, uses Scribecue’s own site', async (t) => {
  const { calls: [[a]] } = await asked(t, () => new Response(''), 'engine.wasm', 'https://site/engine.wasm', from);
  assert.equal(a, 'https://site/engine.wasm');
  const { calls: [[b]] } = await asked(t, () => new Response(''), 'v.onnx', 'https://site/v.onnx', undefined);
  assert.equal(b, 'https://site/v.onnx');
});

test('a download that fails says why', async (t) => {
  await assert.rejects(asked(t, () => { throw new TypeError('Failed to fetch'); }, 'v.onnx', '', from), /reach Hugging Face/);
  await assert.rejects(asked(t, () => new Response('', { status: 404 }), 'v.onnx', '', from), /v\.onnx \(404\)/);
});

test('only the exact file is kept', async () => {
  await checkFile('v.onnx', new Blob(['a voice']), from);
  await checkFile('engine.wasm', new Blob(['anything']), from);
  await assert.rejects(checkFile('v.onnx', new Blob(['another']), from), /wasn’t the one expected/);
});

test('the page may reach Hugging Face and where it keeps big files', () => {
  const csp = read('app/index.html').match(/connect-src[^;]*/)[0];
  assert.ok(csp.includes(' https://huggingface.co ') && csp.includes(' https://*.hf.co '));
});
