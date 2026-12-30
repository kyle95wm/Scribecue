// Runs Kokoro voices for the web version of Scribecue, away from the page so reading a
// block never holds up the video or typing. It downloads transformers.js, kokoro-js and the
// voices from Scribecue's own site (scripts/web-kokoro.sh) and the model from Hugging Face
// (see voicefiles.js), and keeps them in the browser's storage, so they download once and
// then work offline.
//
// Kokoro only runs on the graphics chip (WebGPU): on the processor alone, in a browser, it
// reads slower than real time. Even with one, some computers are too slow, so after the
// download it times a reading (check) and Scribecue only offers the voices if it keeps up.
//
// Messages in: { id, op: 'status' | 'download' | 'remove' | 'check' | 'synthesize' | 'warm', ... }.
// Messages out: { id, ok, result | error }, and { op: 'progress', loaded, total } while
// downloading.

import { chunks, joinReading, CHECK_TEXT } from './kokoro-engine.js';
import { getFile, checkFile } from './voicefiles.js';

const BASE = new URL('../kokoro/', import.meta.url);
const STORE = 'kokoro-model'; // not "scribecue-…", which new versions clear out
const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const CHECK = 'check.json'; // the speed check's result, kept with the files
const url = (name) => new URL(name, BASE).href;
const store = () => caches.open(STORE);

async function manifest() {
  const r = await fetch(url('kokoro.json'), { cache: 'no-cache' }).catch(() => null);
  return r?.ok ? r.json() : null;
}

const gpu = async () => !!(await self.navigator.gpu?.requestAdapter().catch(() => null));

// What's on offer, whether it's downloaded, the voices, and how fast the check found it.
// Without a connection, what's stored is all there is to go on.
async function status() {
  const c = await store();
  const list = await manifest();
  const stored = (await c.keys()).map((k) => k.url);
  const ready = list ? list.files.every((f) => stored.includes(url(f))) : stored.some((u) => /\/kokoro\.js$/.test(u));
  const voices = list?.voices || stored.map((u) => u.match(/\/voices\/(\w+)\.bin$/)?.[1]).filter(Boolean);
  const check = await (await c.match(url(CHECK)))?.json().catch(() => null);
  return { offered: list ? { bytes: list.bytes } : null, ready, voices: ready ? voices : [], speed: ready ? check?.speed ?? null : null, gpu: await gpu() };
}

async function download(report) {
  const list = await manifest();
  if (!list) throw new Error('Kokoro isn’t available here');
  if (!(await gpu())) throw new Error('Kokoro needs a browser that can use the graphics chip');
  const c = await store();
  let loaded = 0;
  const need = [];
  for (const f of list.files) {
    const kept = await c.match(url(f));
    if (kept) loaded += +(kept.headers.get('content-length') || 0);
    else need.push(f);
  }
  for (const f of need) {
    const r = await getFile(f, url(f), list.from);
    const parts = [];
    const reader = r.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      loaded += value.length;
      report(Math.min(loaded, list.bytes), list.bytes);
    }
    const blob = new Blob(parts);
    await checkFile(f, blob, list.from);
    const type = r.headers.get('content-type') || 'application/octet-stream';
    await c.put(url(f), new Response(blob, { headers: { 'Content-Type': type, 'Content-Length': String(blob.size) } }));
  }
  report(list.bytes, list.bytes);
}

async function remove() {
  tts = null;
  await caches.delete(STORE);
}

const read = async (name) => {
  const r = await (await store()).match(url(name));
  if (!r) throw new Error('Kokoro isn’t downloaded');
  return r;
};

let tts = null;
function load() {
  tts ||= (async () => {
    await read('kokoro.js');
    const { env, StyleTextToSpeech2Model, AutoTokenizer } = await import(url('transformers.min.js'));
    // Everything comes from what's stored, never from Hugging Face.
    env.allowLocalModels = false;
    env.useBrowserCache = false;
    env.remoteHost = url('models/');
    env.remotePathTemplate = '{model}/';
    env.fetch = async (u) => (await (await store()).match(String(u))) || new Response(null, { status: 404 });
    const wasm = env.backends.onnx.wasm;
    wasm.wasmPaths = { mjs: url('ort-wasm-simd-threaded.asyncify.mjs'), wasm: url('ort-wasm-simd-threaded.asyncify.wasm') };
    wasm.wasmBinary = await (await read('ort-wasm-simd-threaded.asyncify.wasm')).arrayBuffer();
    wasm.numThreads = 1; // threads need cross-origin isolation, which Pages can't give
    env.useWasmCache = false;
    // kokoro-js reads its voices with Node's fs; this is ours (see scripts/web-kokoro.sh).
    self.kokoroFiles = { readFile: async (name) => new Uint8Array(await (await read(name)).arrayBuffer()) };
    const { KokoroTTS } = await import(url('kokoro.js'));
    // The model's weights are in files beside it, of up to 90 MB (see scripts/web-kokoro.sh).
    const dataFiles = (await (await store()).keys()).filter((k) => /\/onnx\/model\.onnx_data(_\d+)?$/.test(k.url)).length;
    // Full precision: half precision (fp16) reads some blocks as silence.
    const [model, tokenizer] = await Promise.all([
      StyleTextToSpeech2Model.from_pretrained(MODEL, { dtype: 'fp32', device: 'webgpu', use_external_data_format: dataFiles }),
      AutoTokenizer.from_pretrained(MODEL),
    ]);
    return new KokoroTTS(model, tokenizer);
  })();
  tts.catch(() => { tts = null; });
  return tts;
}

async function reading(voice, text, speed) {
  const t = await load();
  const parts = [];
  let rate = 24000;
  for (const part of chunks(text)) {
    try {
      const audio = await t.generate(part, { voice, speed: Math.min(2, Math.max(0.5, speed)) });
      rate = audio.sampling_rate;
      parts.push(audio.audio);
    } catch (e) {
      tts = null; // the graphics chip may have been lost: start afresh next time
      throw e;
    }
  }
  return joinReading(parts, rate);
}

const synthesize = ({ voice, text, speed = 1 }) => reading(voice, text, speed).then((r) => r.wav());

// How many seconds of reading this computer makes in a second, after a first reading to
// get the graphics chip ready. Kept, so it's only checked once.
async function check() {
  await reading('af_heart', 'Ready.', 1);
  const t0 = performance.now();
  const { secs } = await reading('af_heart', CHECK_TEXT, 1);
  const speed = Math.round(secs / ((performance.now() - t0) / 1000) * 10) / 10;
  await (await store()).put(url(CHECK), new Response(JSON.stringify({ speed }), { headers: { 'Content-Type': 'application/json' } }));
  return { speed };
}

// One job at a time, in order: the page sends them one by one, most urgent first.
let queue = Promise.resolve();
self.addEventListener('message', ({ data: m }) => {
  const reply = (p) => p.then(
    (result) => self.postMessage({ id: m.id, ok: true, result }, result instanceof ArrayBuffer ? [result] : []),
    (err) => self.postMessage({ id: m.id, ok: false, error: String(err?.message || err) }),
  );
  if (m.op === 'status') return reply(status()); // doesn't wait for a download or reading
  const run = {
    download: () => download((loaded, total) => self.postMessage({ op: 'progress', loaded, total })),
    remove: () => remove(),
    check: () => check(),
    synthesize: () => synthesize(m),
    warm: () => load().then(() => true),
  }[m.op] || (() => Promise.reject(new Error(`unknown request ${m.op}`)));
  queue = queue.then(() => reply(run()));
});
