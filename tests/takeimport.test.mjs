import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wavInfo, buildBwf, from24 } from '../app/js/bwf.js';
import { createLevels, speech, origins, bestShift, drift, matchTakes, readTake, convertRate, levelOf } from '../app/js/takeimport.js';

// A voice, near enough: a tone, with a little noise under it if there's a room.
const tone = (secs, rate, level = 0.3) => Float32Array.from({ length: Math.round(secs * rate) }, (_, i) => level * Math.sin(i * 2 * Math.PI * 220 / rate) || 1e-3);
// A WAV as a DAW exports it: parts [{ at, secs, level }] on silence, or on room tone.
function wav({ parts, secs, rate = 48000, channels = 1, bits = 24, float = false, only = null, room = 0, stamp = null, rf64 = false }) {
  const n = Math.round(secs * rate), x = new Float32Array(n);
  let seed = 1;
  if (room) for (let i = 0; i < n; i++) { seed = (seed * 16807) % 2147483647; x[i] = room * (seed / 1073741823.5 - 1); }
  for (const p of parts) { const t = tone(p.secs, rate, p.level); const o = Math.round(p.at * rate); for (let i = 0; i < t.length && o + i < n; i++) x[o + i] += t[i]; }
  const size = bits / 8, data = new DataView(new ArrayBuffer(n * channels * size));
  for (let i = 0; i < n; i++) for (let c = 0; c < channels; c++) {
    const v = only == null || only === c ? x[i] : 0, o = (i * channels + c) * size;
    if (float) data.setFloat32(o, v, true);
    else if (bits === 16) data.setInt16(o, Math.round(v * 32767), true);
    else if (bits === 32) data.setInt32(o, Math.round(v * 2147483647), true);
    else { const q = Math.round(v * 0x7fffff); data.setUint8(o, q & 255); data.setUint8(o + 1, (q >> 8) & 255); data.setUint8(o + 2, (q >> 16) & 255); }
  }
  const str = (t) => new TextEncoder().encode(t), u32 = (...v) => new Uint8Array(new Uint32Array(v).buffer), u16 = (...v) => new Uint8Array(new Uint16Array(v).buffer);
  const out = [str(rf64 ? 'RF64' : 'RIFF'), u32(0xffffffff), str('WAVE')];
  if (rf64) out.push(str('ds64'), u32(28), u32(0, 0, data.byteLength, 0, n, 0, 0));
  if (stamp != null) { const b = new DataView(new ArrayBuffer(602)), s = Math.round(stamp * rate); b.setUint32(338, s % 2 ** 32, true); b.setUint32(342, Math.floor(s / 2 ** 32), true); out.push(str('bext'), u32(602), b.buffer); }
  out.push(str('fmt '), u32(16), u16(float ? 3 : 1, channels), u32(rate, rate * channels * size), u16(channels * size, bits), str('data'), u32(rf64 ? 0xffffffff : data.byteLength), data.buffer);
  return new Blob(out);
}
async function scan(file, piece = 4999) {
  const fmt = await wavInfo(file), lv = createLevels(fmt), step = fmt.channels * fmt.bits / 8 * piece;
  const b = new Uint8Array(await file.slice(fmt.at, fmt.at + fmt.len).arrayBuffer());
  for (let o = 0; o < b.length; o += step) lv.push(b.subarray(o, o + step));
  const { levels, use } = lv.end();
  return { fmt, levels, use, runs: speech(levels) };
}
const blocks = [{ start: 2, end: 4, text: 'One.' }, { start: 6, end: 8, text: 'Two.' }, { start: 10, end: 13, text: 'Three.' }, { start: 13.2, end: 15, text: 'Four.' }, { start: 20, end: 22, text: 'Five.' }];
const near = (a, b, tol = 0.02) => assert.ok(Math.abs(a - b) <= tol, `${a} is not near ${b}`);
const match = (s, more = {}) => matchTakes({ runs: s.runs, levels: s.levels, blocks, ...more });

test('wavInfo reads what DAWs write, and turns away what it can’t', async () => {
  const p = { parts: [{ at: 0.1, secs: 0.2 }], secs: 0.5 };
  for (const f of [{ bits: 16 }, { bits: 24 }, { bits: 32 }, { bits: 32, float: true }]) {
    const i = await wavInfo(wav({ ...p, ...f, channels: 2, rate: 44100 }));
    assert.deepEqual([i.bits, i.float, i.channels, i.rate, i.secs, i.stamp], [f.bits, !!f.float, 2, 44100, 0.5, null]);
  }
  assert.equal((await wavInfo(wav({ ...p, stamp: 3600 }))).stamp, 3600);
  assert.equal((await wavInfo(wav({ ...p, stamp: 86000, rate: 96000 }))).stamp, 86000, 'past 32 bits of samples');
  assert.equal((await wavInfo(wav({ ...p, rf64: true }))).secs, 0.5);
  await assert.rejects(wavInfo(new Blob(['nope'])), /isn’t a WAV/);
  await assert.rejects(wavInfo(wav({ parts: [], secs: 0 })), /no sound/);
  const mine = buildBwf({ takes: [{ start: 1, samples: tone(1, 48000) }], secs: 4, startSecs: 3600 });
  assert.equal((await wavInfo(mine)).stamp, 3600, 'Scribecue’s own narration');
});

test('each clip goes to its block, exactly where the DAW had it', async () => {
  const s = await scan(wav({ parts: [{ at: 1.8, secs: 1.5 }, { at: 6.4, secs: 1 }, { at: 20, secs: 1.5 }], secs: 24 }));
  const { takes, loose } = match(s);
  assert.deepEqual(takes.map((t) => t.block), [0, 1, 4]);
  assert.deepEqual(loose, []);
  near(takes[0].a, 1.8); near(takes[0].z, 3.3); near(takes[1].a, 6.4);
  assert.ok(takes.every((t) => !t.cut && !t.over));
});

test('room tone all through is split at its pauses, with pauses inside a block kept', async () => {
  const s = await scan(wav({ room: 0.001, parts: [{ at: 2, secs: 0.7 }, { at: 3.2, secs: 0.6 }, { at: 6, secs: 1.5 }, { at: 10, secs: 0.6 }, { at: 13.3, secs: 1 }], secs: 24 }));
  const { takes } = match(s);
  assert.deepEqual(takes.map((t) => t.block), [0, 1, 2, 3], 'a short reading of a long block counts too');
  assert.ok(takes[0].a < 2 && takes[0].a >= 1.69, 'a little room before it');
  assert.ok(takes[0].z > 3.8);
});

test('a reading that runs over stays whole; one read straight into the next block is cut', async () => {
  // Block 3 runs 1 s past its end, into block 4, which has no reading of its own.
  const over = match(await scan(wav({ parts: [{ at: 10, secs: 3.9 }], secs: 24 }))).takes;
  assert.deepEqual(over.map((t) => [t.block, t.over]), [[2, 'slot']]);
  // The same, with a short pause before its last words.
  const pause = match(await scan(wav({ room: 0.001, parts: [{ at: 10, secs: 3 }, { at: 13.35, secs: 0.4 }], secs: 24 }))).takes;
  assert.deepEqual(pause.map((t) => t.block), [2]);
  // Blocks 3 and 4 in one breath.
  const both = match(await scan(wav({ parts: [{ at: 10, secs: 5 }], secs: 24 }))).takes;
  assert.deepEqual(both.map((t) => [t.block, !!t.cut]), [[2, false], [3, true]]);
  near(both[0].z, both[1].a);
  near(both[1].a, 13.2, 0.51);
});

test('sound near no block is listed apart, and a line just outside its block isn’t', async () => {
  const s = await scan(wav({ parts: [{ at: 1.2, secs: 0.5 }, { at: 17, secs: 1 }], secs: 24 }));
  const { takes, loose } = match(s);
  assert.deepEqual(takes.map((t) => t.block), [0]);
  assert.equal(loose.length, 1);
  near(loose[0].a, 17);
});

test('where the file begins: its timestamp, the start of the video, or lined up with the blocks', async () => {
  const parts = blocks.map((b) => ({ at: b.start, secs: 1 }));
  const { runs } = await scan(wav({ parts, secs: 24 }));
  const first = (o) => { const [f] = origins({ runs, blocks, ...o }); return [f.id, Math.round(f.at * 100) / 100]; };
  assert.deepEqual(first({}), ['video', 0]);
  assert.deepEqual(first({ stamp: 3600, start: 3600 }), ['stamp', 0]);
  // A DAW that started at an hour, for a recording file that says 0: the timestamp is wrong.
  assert.deepEqual(first({ stamp: 3600, start: 0 }), ['video', 0]);
  // Trimmed to the first take, with a timestamp that says so, and without.
  const cut = (await scan(wav({ parts: parts.map((p) => ({ ...p, at: p.at - 2 })), secs: 22 }))).runs;
  assert.deepEqual(origins({ runs: cut, blocks, stamp: 3602, start: 3600 })[0], { id: 'stamp', at: 2 });
  const [f] = origins({ runs: cut, blocks });
  assert.equal(f.id, 'blocks'); near(f.at, 2, 0.03);
  // Two takes are too few to line up by: the narrator says where it begins.
  assert.equal(bestShift(cut.slice(0, 2), blocks), null);
  assert.ok(origins({ runs: cut.slice(0, 2), blocks, playhead: 7 }).some((o) => o.id === 'playhead' && o.at === 7));
});

test('lines that land later and later say the frame rates differ', () => {
  const many = Array.from({ length: 60 }, (_, i) => ({ start: 10 + i * 13 + (i % 5), end: 12 + i * 13 + (i % 5), text: 'x' }));
  const runs = (f) => many.map((b) => ({ a: b.start * f, z: b.end * f }));
  assert.equal(drift(runs(1), many, 0), 0);
  assert.ok(drift(runs(1.001), many, 0) > 0.4);
});

test('a take is read out at 48 kHz, mono, as loud as it was', async () => {
  for (const f of [{ rate: 44100, bits: 16, channels: 2 }, { rate: 48000, bits: 24, channels: 2, only: 1 }, { rate: 96000, bits: 32, float: true }]) {
    const file = wav({ parts: [{ at: 2, secs: 1.5, level: 0.3 }], secs: 5, ...f });
    const s = await scan(file), t = match(s).takes[0], r = await readTake(file, s.fmt, s.use, t.a, t.z);
    near(r.duration, 1.5, 0.03);
    near(r.peak, 20 * Math.log10(0.3), 0.15);
    const x = from24(r.pcm);
    let cross = 0;
    for (let i = 1; i < x.length; i++) if (x[i - 1] < 0 && x[i] >= 0) cross++;
    near(cross / r.duration, 220, 5);
    near(levelOf(s.levels, t.a, t.z).peak, r.peak, 0.2);
  }
  // Nothing above what 48 kHz can hold folds back down.
  const hi = Float32Array.from({ length: 9600 }, (_, i) => Math.sin(i * 2 * Math.PI * 35000 / 96000));
  assert.ok(Math.max(...convertRate(hi, 96000).slice(200, -200).map(Math.abs)) < 0.01);
});
