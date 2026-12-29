// The full mix, made by the mixer worker under Node from WAV programmes built in memory.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInThisContext, constants } from 'node:vm';
import { stepDip, dipLevel, isDip, typedDip, typedDipBy, blockDipOf, dipFor, isVol, typedVol, volGain, DIPS, MAX_DIP, FADES, LOUDNESS } from '../app/js/tts.js';
import { MIX_FORMATS } from '../app/js/mp3.js';

const app = (f) => new URL(`../app/${f}`, import.meta.url);
let sink = () => {};
globalThis.self = globalThis;
globalThis.postMessage = (m) => sink(m);
// The AC-3 decoder is loaded with import(), which a script run this way has to be let do.
globalThis.importScripts = (...fs) => {
  for (const f of fs) {
    const url = new URL(f, app('js/'));
    runInThisContext(readFileSync(url, 'utf8'), { filename: url.href, importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER });
  }
};
await import('../app/js/mix-worker.js');

// A WAV programme: fn(channel, seconds) gives each sample.
function programme(secs, channels, fn, rate = 48000) {
  const frames = Math.round(secs * rate), data = frames * channels * 2;
  const dv = new DataView(new ArrayBuffer(44 + data));
  const str = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); dv.setUint32(4, 36 + data, true); str(8, 'WAVE');
  str(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, channels, true);
  dv.setUint32(24, rate, true); dv.setUint32(28, rate * channels * 2, true); dv.setUint16(32, channels * 2, true); dv.setUint16(34, 16, true);
  str(36, 'data'); dv.setUint32(40, data, true);
  for (let i = 0; i < frames; i++) for (let c = 0; c < channels; c++) dv.setInt16(44 + (i * channels + c) * 2, Math.round(fn(c, i / rate) * 32767), true);
  return new File([dv.buffer], 'programme.wav', { type: 'audio/wav' });
}
const sine = (amp, hz = 440) => (c, t) => amp * Math.sin(2 * Math.PI * hz * t);
// Readings for the mixer, one for each [start, end, dB], as a tone at amp (or silence),
// mono 16-bit at 22050 Hz, as the page sends them.
function readings(spans, amp = 0, dip = 10, rate = 22050) {
  return spans.map(([a, b, db = dip]) => ({
    start: a, rate, dip: db,
    samples: Int16Array.from({ length: Math.round((b - a) * rate) }, (_, i) => Math.round(amp * 32767 * Math.sin(2 * Math.PI * 1000 * i / rate))),
  }));
}

function mix(file, opts) {
  const job = { cmd: 'mix', file, track: 0, readings: [], fade: 0.25, video: 1, reading: 1, kbps: 0, target: null, ceiling: -1, stems: false, ...opts };
  return new Promise((resolve) => {
    sink = (m) => { if (m.type !== 'progress') resolve(m); };
    self.onmessage({ data: job });
  });
}
// A WAV the mixer made, as { rate, channels, l, r } in −1..1. m: the mixer's answer, or a
// blob; part: which of its files.
async function decode(m, part = 'mix') {
  const blob = m instanceof Blob ? m : m.files.find((f) => f.part === part).blob;
  const dv = new DataView(await blob.arrayBuffer());
  const channels = dv.getUint16(22, true), rate = dv.getUint32(24, true), n = dv.getUint32(40, true) / 2 / channels;
  const l = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    l[i] = dv.getInt16(44 + i * 2 * channels, true) / 32768;
    r[i] = channels === 2 ? dv.getInt16(46 + i * 4, true) / 32768 : l[i];
  }
  return { rate, channels, l, r };
}
const peak = (d, a, b) => { let m = 0; for (let i = Math.round(a * 48000); i < Math.round(b * 48000); i++) m = Math.max(m, Math.abs(d[i])); return m; };
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a.toFixed(4)}, expected ${b.toFixed(4)}`);

test('the programme goes down by the dip while a reading plays, over the fade, and back up', async () => {
  const m = await mix(programme(4, 2, sine(0.5)), { readings: readings([[1, 2]]) });
  assert.equal(m.type, 'mix');
  const { rate, l, r } = await decode(m);
  assert.equal(rate, 48000);
  assert.equal(l.length, 4 * 48000);
  const down = 0.5 * 10 ** (-10 / 20);
  near(peak(l, 0.2, 0.9), 0.5, 0.002, 'before');
  near(peak(l, 1.3, 1.9), down, 0.002, 'during');
  near(peak(r, 1.3, 1.9), down, 0.002, 'right side too');
  near(peak(l, 2.4, 3.9), 0.5, 0.002, 'after');
  // halfway down a quarter of a second in: 5 dB
  near(peak(l, 1.12, 1.13), 0.5 * 10 ** (-5 / 20), 0.01, 'halfway through the fade');
});

test('with the dip off, the programme stays where it is; the readings play at their time and level', async () => {
  const m = await mix(programme(4, 1, sine(0.2)), { readings: readings([[1.5, 2.5]], 0.3, 0), reading: 0.5 });
  const { l, r } = await decode(m);
  near(peak(l, 0.5, 1.4), 0.2, 0.002, 'programme alone (mono to both sides)');
  near(peak(r, 0.5, 1.4), 0.2, 0.002, 'right');
  near(peak(l, 1.6, 2.4), 0.2 + 0.15, 0.01, 'programme and reading at half level');
  near(peak(l, 2.6, 3.9), 0.2, 0.002, 'after');
});

test('the mix slider’s levels apply to the programme', async () => {
  const { l } = await decode(await mix(programme(1, 2, sine(0.5)), { video: 0.5 }));
  near(peak(l, 0.1, 0.9), 0.25, 0.002, 'programme at half');
});

test('peaks stay under −1 dBFS, without changing the level elsewhere', async () => {
  const m = await mix(programme(3, 2, sine(0.95)), { readings: readings([[1, 2]], 0.9, 0) });
  const { l } = await decode(m);
  assert.ok(peak(l, 0, 3) <= 10 ** (-1 / 20) + 1e-3, `peak ${peak(l, 0, 3)}`);
  near(peak(l, 0.1, 0.6), 0.891, 0.01, 'a loud programme is held at the ceiling');
  near(peak(l, 2.4, 2.9), 0.891, 0.01, 'and lets go after');
  const quiet = await decode(await mix(programme(1, 2, sine(0.3)), {}));
  near(peak(quiet.l, 0.1, 0.9), 0.3, 0.002, 'a quiet programme is untouched');
});

test('readings past the end of the programme are kept whole', async () => {
  const { l } = await decode(await mix(programme(3, 2, () => 0), { readings: readings([[3, 4.5]], 0.3) }));
  assert.ok(l.length >= 4.5 * 48000);
  near(peak(l, 3.5, 4.4), 0.3, 0.01, 'the reading after the end');
});

test('5.1 is folded to stereo, without the LFE', async () => {
  const sides = [0.2, 0, 0.1, 0.5, 0, 0]; // L, R, C, LFE, Ls, Rs
  const { l, r } = await decode(await mix(programme(1, 6, (c, t) => sides[c] * Math.sin(2 * Math.PI * 440 * t)), {}));
  near(peak(l, 0.1, 0.9), 0.2 + 0.1 * Math.SQRT1_2, 0.003, 'left: L and centre');
  near(peak(r, 0.1, 0.9), 0.1 * Math.SQRT1_2, 0.003, 'right: centre only');
});

// tones-5.0.eac3: E-AC-3 5.0, eight frames with a tone at 0.25 for each speaker (left 300 Hz,
// right 500, centre 700, left surround 1100, right surround 1300). Without an LFE the
// surrounds come straight after the centre, not where a WAV has them.
function eac3Programme() {
  const bytes = readFileSync(new URL('./tones-5.0.eac3', import.meta.url));
  const size = (n) => [0x10 | (n >> 24), (n >> 16) & 255, (n >> 8) & 255, n & 255];
  const el = (id, body) => [...id, ...size(body.length), ...body];
  const str = (s) => [...s].map((c) => c.charCodeAt(0));
  const f64 = (x) => { const dv = new DataView(new ArrayBuffer(8)); dv.setFloat64(0, x); return [...new Uint8Array(dv.buffer)]; };
  const track = el([0xae], [...el([0xd7], [1]), ...el([0x83], [2]), ...el([0x86], str('A_EAC3')), ...el([0xe1], [...el([0xb5], f64(48000)), ...el([0x9f], [5])])]);
  const blocks = [];
  for (let k = 0; k < 8; k++) blocks.push(...el([0xa3], [0x81, (k * 32) >> 8, (k * 32) & 255, 0x80, ...bytes.subarray(k * 768, (k + 1) * 768)]));
  const segment = el([0x18, 0x53, 0x80, 0x67], [...el([0x16, 0x54, 0xae, 0x6b], track), ...el([0x1f, 0x43, 0xb6, 0x75], [...el([0xe7], [0]), ...blocks])]);
  return new File([new Uint8Array([...el([0x1a, 0x45, 0xdf, 0xa3], el([0x42, 0x82], str('webm'))), ...segment])], 'programme.mkv');
}
// How loud a tone of hz is, by the Goertzel algorithm, in dB against 0.25.
function toneDb(s, hz, rate = 48000) {
  const w = 2 * Math.cos(2 * Math.PI * hz / rate);
  let s1 = 0, s2 = 0;
  for (const v of s) { const x = v + w * s1 - s2; s2 = s1; s1 = x; }
  return 20 * Math.log10(Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - w * s1 * s2)) * 2 / s.length / 0.25);
}

test('E-AC-3 5.0 is folded to stereo by what each channel is', async () => {
  const m = await mix(eac3Programme(), { ceiling: 0 });
  assert.equal(m.type, 'mix', m.message);
  const { l, r } = await decode(m);
  const a = l.subarray(3072, 9216), b = r.subarray(3072, 9216);
  for (const [hz, wl, wr, what] of [[300, 0, null, 'left'], [500, null, 0, 'right'], [700, -3, -3, 'centre'], [1100, -3, null, 'left surround'], [1300, null, -3, 'right surround']]) {
    for (const [side, s, w] of [['left', a, wl], ['right', b, wr]]) {
      const v = toneDb(s, hz);
      if (w === null) assert.ok(v < -30, `the ${what} shouldn't be on the ${side}: ${v.toFixed(1)} dB`);
      else near(v, w, 0.5, `the ${what} on the ${side}, in dB`);
    }
  }
});

test('as an MP3', async () => {
  const m = await mix(programme(2, 2, sine(0.3)), { kbps: 192 });
  const blob = m.files[0].blob;
  assert.equal(blob.type, 'audio/mpeg');
  const b = new Uint8Array(await blob.arrayBuffer());
  assert.ok(b[0] === 0xff && (b[1] & 0xe0) === 0xe0, 'starts with an MP3 frame');
  const want = 2 * 192000 / 8;
  assert.ok(Math.abs(b.length - want) < want * 0.15, `${b.length} bytes`);
  const odd = await mix(programme(1, 2, sine(0.3), 22050), { kbps: 192 });
  assert.equal(odd.type, 'unsupported');
});

test('each block can have its own dip, or none', async () => {
  const m = await mix(programme(5, 2, sine(0.5)), { readings: readings([[0.5, 1.5, 0], [2.5, 3.5, 20]]) });
  const { l } = await decode(m);
  near(peak(l, 0.8, 1.4), 0.5, 0.002, 'not lowered');
  near(peak(l, 3, 3.4), 0.05, 0.002, 'lowered 20 dB');
  near(peak(l, 4, 4.9), 0.5, 0.002, 'back up');
});

test('the dip moves from one block’s to the next without jumping', async () => {
  const m = await mix(programme(3, 2, sine(0.5)), { readings: readings([[0.5, 1.5, 6], [1.5, 2.5, 18]]) });
  const { l } = await decode(m);
  near(peak(l, 1.2, 1.45), 0.5 * 10 ** (-6 / 20), 0.002, 'first block');
  // from 6 to 18 dB takes two thirds of the fade
  near(peak(l, 1.5 + 0.25 * 2 / 3 + 0.02, 2.4), 0.5 * 10 ** (-18 / 20), 0.002, 'second block');
  const mid = peak(l, 1.58, 1.59);
  assert.ok(mid < 0.5 * 10 ** (-6 / 20) && mid > 0.5 * 10 ** (-18 / 20), `between: ${mid}`);
});

test('a loudness target brings the mix to it', async () => {
  // A 1 kHz tone in both channels at −20 dBFS measures about −20 LUFS.
  const as = await mix(programme(6, 2, sine(0.1, 1000)), {});
  near(as.loudness, -20, 0.1, 'measured as it comes');
  assert.equal(as.was, null);
  const m = await mix(programme(6, 2, sine(0.1, 1000)), { target: -23 });
  near(m.was, -20, 0.1, 'before');
  near(m.loudness, -23, 0.1, 'after');
  const { l } = await decode(m);
  near(peak(l, 1, 5), 0.1 * 10 ** (-3 / 20), 0.002, 'turned down 3 dB');
  // Brought up: the limiter keeps peaks under the ceiling.
  const up = await mix(programme(6, 2, sine(0.1, 1000)), { target: -5, ceiling: -2 });
  assert.ok(peak((await decode(up)).l, 0, 6) <= 10 ** (-2 / 20) + 1e-3);
  const quiet = await mix(programme(2, 2, () => 0), { target: -23 });
  assert.equal(quiet.type, 'mix', 'silence is left as it is');
});

test('stems: the lowered programme and the readings, which add up to the mix', async () => {
  const m = await mix(programme(3, 2, sine(0.4)), { readings: readings([[1, 2]], 0.3), stems: true });
  assert.deepEqual(m.files.map((f) => f.part), ['mix', 'programme', 'readings']);
  const mixed = await decode(m), prog = await decode(m, 'programme'), said = await decode(m, 'readings');
  assert.equal(prog.channels, 2);
  assert.equal(said.channels, 1);
  near(peak(prog.l, 1.3, 1.9), 0.4 * 10 ** (-10 / 20), 0.002, 'programme lowered');
  near(peak(said.l, 0.2, 0.9), 0, 0.001, 'no reading yet');
  near(peak(said.l, 1.2, 1.9), 0.3, 0.005, 'the reading');
  let worst = 0;
  for (let i = 0; i < mixed.l.length; i += 7) worst = Math.max(worst, Math.abs(mixed.l[i] - prog.l[i] - said.l[i]));
  assert.ok(worst < 0.001, `stems differ from the mix by ${worst}`);
});

test('playback dips the same way: the same steps and levels', () => {
  let db = 0;
  for (let k = 0; k < 15; k++) db = stepDip(db, 10, 1 / 60, 0.25);
  near(db, 10, 1e-9, 'all the way down after the fade');
  for (let k = 0; k < 7; k++) db = stepDip(db, 0, 1 / 60, 0.25, 10);
  near(db, 10 * (1 - 7 / 15), 1e-9, 'partway back up');
  assert.equal(stepDip(3, 10, 1 / 60, 0), 10, 'no fade: straight there');
  near(dipLevel(10), 10 ** (-10 / 20), 1e-12, 'level');
  assert.equal(dipLevel(0), 1);
  assert.ok(isDip(0) && isDip(15) && isDip(7) && isDip(40) && !isDip(41) && !isDip(-1) && !isDip(7.5) && !isDip('7') && !isDip(undefined));
});

test('a custom dip is a whole number of dB, up to 40', () => {
  assert.equal(MAX_DIP, 40);
  assert.equal(typedDip('12'), 12);
  assert.equal(typedDip(' 7.6 '), 8, 'rounded');
  assert.equal(typedDip('40'), 40);
  assert.equal(typedDip('41'), null);
  assert.equal(typedDip('0'), null, 'the settings need some dip: untick the box for none');
  assert.equal(typedDip('0', 0), 0, 'a block can have none');
  for (const bad of ['', '  ', 'loud', '-3', undefined, null]) assert.equal(typedDip(bad), null, String(bad));
});

test('a block’s dip follows the setting, more or less, or not at all', () => {
  assert.equal(dipFor({}, 10), 10, 'as set');
  assert.equal(dipFor({ dipBy: 5 }, 10), 15);
  assert.equal(dipFor({ dipBy: -5 }, 10), 5);
  assert.equal(dipFor({ dipBy: 5 }, 6), 11, 'moves with the setting');
  assert.equal(dipFor({ dipBy: -10 }, 6), 0, 'never below none');
  assert.equal(dipFor({ dipBy: 30 }, 20), MAX_DIP, 'never past 40 dB');
  assert.equal(dipFor({ dip: 0, dipBy: 5 }, 10), 0, 'no dip');
  // Exact dips from before 0.61 become the difference, so they sound the same.
  assert.deepEqual(blockDipOf({ dip: 20 }, 10), { dipBy: 10 });
  assert.deepEqual(blockDipOf({ dip: 6 }, 10), { dipBy: -4 });
  assert.deepEqual(blockDipOf({ dip: 10 }, 10), {}, 'the same as set');
  assert.deepEqual(blockDipOf({ dip: 0 }, 10), { dip: 0 });
  assert.deepEqual(blockDipOf({ dipBy: 3 }, 10), { dipBy: 3 });
  assert.deepEqual(blockDipOf({ dipBy: 0 }, 10), {});
  assert.equal(typedDipBy('+7'), 7);
  assert.equal(typedDipBy('−3'), -3, 'a typographic minus too');
  assert.equal(typedDipBy('0'), 0);
  assert.equal(typedDipBy('41'), null);
  assert.equal(typedDipBy('more'), null);
});

test('a block’s volume is a whole percentage from 25 to 200', () => {
  assert.ok(isVol(25) && isVol(150) && isVol(200) && !isVol(100) && !isVol(24) && !isVol(201) && !isVol(50.5));
  assert.equal(typedVol('150%'), 150);
  assert.equal(typedVol(' 80 '), 80);
  assert.equal(typedVol('20'), null);
  assert.equal(typedVol('loud'), null);
  assert.equal(volGain({ vol: 150 }), 1.5);
  assert.equal(volGain({}), 1);
});

test('a reading’s volume carries into the mix', async () => {
  const p = programme(2, 2, () => 0);
  const at = async (gain) => peak((await decode(await mix(p, { readings: readings([[0.2, 1.8]], 0.2).map((r) => ({ ...r, gain })) }))).l, 0.5, 1.5);
  const one = await at(1);
  near(await at(0.5), one * 0.5, 0.002, 'half');
  near(await at(1.5), one * 1.5, 0.002, 'one and a half');
});

test('a custom dip lowers the mix as far as asked', async () => {
  const m = await mix(programme(2, 2, sine(0.5)), { readings: readings([[0.2, 1.8]], 0, 10).map((r) => ({ ...r, dip: 32 })), fade: 0.1 });
  near(peak((await decode(m)).l, 1, 1.5), 0.5 * dipLevel(32), 0.002, '32 dB down');
});

test('the settings offer the dips, fades, formats and loudness targets there are', () => {
  const html = readFileSync(app('index.html'), 'utf8');
  const values = (id) => [...html.match(new RegExp(`<select id="${id}"[^>]*>([\\s\\S]*?)</select>`))[1].matchAll(/value="([^"]*)"/g)].map((x) => x[1]);
  assert.deepEqual(values('ttsDipDb'), [...DIPS.map(String), 'custom']);
  assert.deepEqual(values('ttsDipFade').map(Number), FADES);
  assert.deepEqual(values('ttsMixAs'), Object.keys(MIX_FORMATS));
  assert.deepEqual(values('ttsLoudness'), Object.keys(LOUDNESS));
  // What ffmpeg makes (ffmpeg/server.py), and only while it's running.
  const server = readFileSync(new URL('../ffmpeg/server.py', import.meta.url), 'utf8');
  for (const [k, f] of Object.entries(MIX_FORMATS).filter(([, f]) => f.ffmpeg)) {
    assert.match(server, new RegExp(`"${f.ffmpeg}": \\(\\[.*\\], "${f.ext}"\\)`), k);
    assert.match(html, new RegExp(`<option value="${k}" class="ffonly" hidden>`), k);
  }
  assert.deepEqual(values('ttsMixInto'), ['', 'add', 'replace']);
});

test('for ffmpeg, the mix stays a WAV and the stems are still MP3s', async () => {
  const m = await mix(programme(1, 2, sine(0.3)), { readings: readings([[0.2, 0.6]], 0.2), kbps: 128, wavMix: true, stems: true });
  const types = Object.fromEntries(m.files.map((f) => [f.part, f.blob.type]));
  assert.deepEqual(types, { mix: 'audio/wav', programme: 'audio/mpeg', readings: 'audio/mpeg' });
  assert.equal((await decode(m)).rate, 48000);
});

// ---- Pauses for extended blocks

const rms = (a, from, to, rate) => {
  let e = 0;
  const i = Math.round(from * rate), j = Math.round(to * rate);
  for (let k = i; k < j; k++) e += a[k] * a[k];
  return Math.sqrt(e / (j - i));
};

test('at a pause the programme stops and picks up where it was', async () => {
  const f = programme(4, 2, sine(0.5));
  const m = await mix(f, { pauses: [{ at: 1, secs: 2 }] });
  const { rate, l } = await decode(m);
  assert.equal(l.length, 6 * rate);
  assert.ok(rms(l, 0.1, 0.9, rate) > 0.3);
  assert.equal(rms(l, 1.05, 2.95, rate), 0);
  assert.ok(rms(l, 3.1, 5.9, rate) > 0.3);
  // After the pause it's the same sound as without one, frame for frame.
  const whole = await decode(await mix(f, {}));
  const k = Math.round(3.5 * rate);
  assert.ok(Math.abs(l[k] - whole.l[k - 2 * rate]) < 0.001);
});

test('the programme stops and starts without a click', async () => {
  const { rate, l } = await decode(await mix(programme(2, 2, () => 0.5), { pauses: [{ at: 1, secs: 1 }] }));
  let jump = 0;
  for (let k = 1; k < l.length - 1000; k++) jump = Math.max(jump, Math.abs(l[k + 1] - l[k]));
  assert.ok(jump < 0.01, `jumped by ${jump}`);
  assert.ok(rate);
});

test('a reading plays through its pause, and the programme comes back at its level', async () => {
  const m = await mix(programme(4, 2, sine(0.25)), { pauses: [{ at: 1, secs: 2 }], readings: readings([[1, 3, 0]], 0.5), fade: 0.25 });
  const { rate, l } = await decode(m);
  assert.ok(rms(l, 1.1, 2.9, rate) > 0.3);
  const plain = await decode(await mix(programme(4, 2, sine(0.25)), {}));
  assert.ok(Math.abs(rms(l, 3.2, 5.8, rate) - rms(plain.l, 1.2, 3.8, rate)) < 0.002);
});

test('pauses at the very start, together, and past the programme all happen', async () => {
  const f = programme(2, 2, sine(0.5));
  const m = await mix(f, { pauses: [{ at: 0, secs: 1 }, { at: 1, secs: 0.5 }, { at: 1, secs: 0.5 }, { at: 5, secs: 1 }] });
  const { rate, l } = await decode(m);
  assert.equal(l.length, 8 * rate); // the 2 s programme, 3 s to the last pause, 3 s of pauses
  assert.equal(rms(l, 0, 0.99, rate), 0);
  assert.ok(rms(l, 1.1, 1.9, rate) > 0.3);
  assert.equal(rms(l, 2.05, 2.95, rate), 0);
  assert.ok(rms(l, 3.1, 3.9, rate) > 0.3);
  assert.equal(rms(l, 4.05, 8, rate), 0);
});

test('without the narration, it is the programme as it was with the pauses in it', async () => {
  const { rate, l } = await decode(await mix(programme(3, 2, sine(0.5)), { pauses: [{ at: 1, secs: 1 }], ceiling: 0 }));
  const plain = await decode(await mix(programme(3, 2, sine(0.5)), { ceiling: 0 }));
  assert.ok(Math.abs(rms(l, 0.1, 0.9, rate) - rms(plain.l, 0.1, 0.9, rate)) < 0.0005);
});

test('stems and a loudness target keep the pauses', async () => {
  const m = await mix(programme(3, 2, sine(0.25)), { pauses: [{ at: 1, secs: 1 }], readings: readings([[1, 2, 0]], 0.5), stems: true, target: -23 });
  for (const part of ['mix', 'programme', 'readings']) assert.equal((await decode(m, part)).l.length, 4 * 48000, part);
  const prog = await decode(m, 'programme');
  assert.equal(rms(prog.l, 1.05, 1.95, 48000), 0);
});

test('the original sound is never lowered, and is as long as the mix, stops and all', async () => {
  const job = { pauses: [{ at: 1, secs: 1 }], readings: readings([[1, 2, 0], [3, 4, 12]], 0.3), video: 0.5 };
  const m = await mix(programme(4, 2, sine(0.4)), { ...job, original: true });
  assert.deepEqual(m.files.map((f) => f.part), ['mix', 'original']);
  const mixed = await decode(m), { l, r, channels } = await decode(m, 'original');
  assert.equal(channels, 2);
  assert.equal(l.length, mixed.l.length);
  near(peak(l, 0.2, 0.9), 0.4, 0.002, 'before, whatever the mix slider says');
  assert.equal(peak(l, 1.05, 1.95), 0, 'silent while the picture is held');
  near(peak(l, 3.3, 3.9), 0.4, 0.002, 'not lowered under a reading');
  near(peak(r, 3.3, 3.9), 0.4, 0.002, 'right side too');
  // With a loudness target, it moves with the mix.
  const loud = await mix(programme(4, 2, sine(0.1)), { target: -16, original: true });
  near(peak((await decode(loud, 'original')).l, 1, 3), peak((await decode(loud)).l, 1, 3), 0.002, 'the same level as the mix with nothing read');
  // With stems too, each stays itself.
  assert.deepEqual((await mix(programme(1, 2, sine(0.1)), { stems: true, original: true })).files.map((f) => f.part), ['mix', 'programme', 'readings', 'original']);
});
