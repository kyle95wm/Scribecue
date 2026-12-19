// Writes the narrator's chosen takes as one Broadcast WAV (BWF): mono, 24-bit, silent
// apart from the takes, stamped with the programme's start so a DAW can place it, with a
// marker per block. The file is put together from small pieces and a shared run of
// silence, so a two-hour programme never has to sit in memory as one array.

const SILENCE = 1 << 24; // bytes in the shared silent piece: big, so a long WAV is few pieces
const NOTE = 'scbc'; // Scribecue's chunk: the script a narration was recorded against

const ascii = (view, o, t, max = t.length) => { for (let i = 0; i < Math.min(t.length, max); i++) view.setUint8(o + i, t.charCodeAt(i) & 0x7f); };

function chunk(id, body) {
  const len = body.byteLength ?? body.size, pad = len % 2;
  const head = new DataView(new ArrayBuffer(8));
  ascii(head, 0, id); head.setUint32(4, len, true);
  return [head.buffer, body, ...(pad ? [new Uint8Array(1)] : [])];
}

// Float32 samples (−1…1) as little-endian 24-bit.
export function to24(samples) {
  const out = new Uint8Array(samples.length * 3);
  for (let i = 0, o = 0; i < samples.length; i++, o += 3) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    const n = Math.round(v * 0x7fffff);
    out[o] = n & 255; out[o + 1] = (n >> 8) & 255; out[o + 2] = (n >> 16) & 255;
  }
  return out;
}

// Raw 24-bit samples back to floats, as to24 made them.
export function from24(bytes) {
  const out = new Float32Array(Math.floor(bytes.length / 3));
  for (let i = 0, o = 0; i < out.length; i++, o += 3) {
    const n = (bytes[o] | (bytes[o + 1] << 8) | (bytes[o + 2] << 16)) << 8 >> 8;
    out[i] = n / 0x7fffff;
  }
  return out;
}

// Raw 24-bit samples (a Blob) with the first `fadeIn` and last `fadeOut` samples faded,
// in a straight line from and to silence: a part of a take, so its cut ends don't click.
// Only the ends are read; the rest stays in the Blob.
export async function fadeEnds24(pcm, fadeIn, fadeOut) {
  const n = Math.floor(pcm.size / 3), a = Math.min(fadeIn, n), z = Math.min(fadeOut, n - a);
  if (!a && !z) return pcm;
  const ramp = async (from, m, up) => {
    const b = new Uint8Array(await pcm.slice(from * 3, (from + m) * 3).arrayBuffer());
    for (let k = 0, o = 0; k < m; k++, o += 3) {
      const v = Math.round(((b[o] | (b[o + 1] << 8) | (b[o + 2] << 16)) << 8 >> 8) * (up ? k + 0.5 : m - k - 0.5) / m);
      b[o] = v & 255; b[o + 1] = (v >> 8) & 255; b[o + 2] = (v >> 16) & 255;
    }
    return b;
  };
  return new Blob([await ramp(0, a, true), pcm.slice(a * 3, (n - z) * 3), await ramp(n - z, z, false)]);
}

// A 24-bit mono WAV file from raw 24-bit samples (a Blob or bytes): what a take is kept as.
export function wav24(pcm, rate = 48000) {
  const len = pcm.byteLength ?? pcm.size;
  const h = new DataView(new ArrayBuffer(44));
  ascii(h, 0, 'RIFF'); h.setUint32(4, 36 + len, true); ascii(h, 8, 'WAVE'); ascii(h, 12, 'fmt ');
  h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true); h.setUint32(24, rate, true);
  h.setUint32(28, rate * 3, true); h.setUint16(32, 3, true); h.setUint16(34, 24, true);
  ascii(h, 36, 'data'); h.setUint32(40, len, true);
  return new Blob([h.buffer, pcm], { type: 'audio/wav' });
}
export const WAV24_HEADER = 44;

// takes: [{ start, samples }] (seconds from programme start; Float32Array at `rate`) or
// [{ start, pcm }] (raw 24-bit samples, a Blob or bytes), in time order and not
// overlapping. markers: [{ at, label }] (seconds).
// startSecs: the programme's start timecode as seconds since midnight (for bext).
// note: the script it was recorded against, kept in a chunk of Scribecue's own (see
// readNote). DAWs skip chunks they don't know.
// Returns a Blob. Throws if the file would be over 4 GB.
export function buildBwf({ takes, markers = [], note = null, secs, rate = 48000, startSecs = 0, description = '', originator = 'Scribecue', date = new Date() }) {
  const total = Math.round(secs * rate);
  const bytes = total * 3;
  if (bytes > 0xf0000000) throw new Error('the programme is too long for a WAV file (over 4 GB)');

  const fmt = new DataView(new ArrayBuffer(16));
  fmt.setUint16(0, 1, true); fmt.setUint16(2, 1, true); fmt.setUint32(4, rate, true);
  fmt.setUint32(8, rate * 3, true); fmt.setUint16(12, 3, true); fmt.setUint16(14, 24, true);

  const history = 'A=PCM,F=' + rate + ',W=24,M=mono,T=Scribecue\r\n';
  const bext = new DataView(new ArrayBuffer(602 + history.length));
  ascii(bext, 0, description, 256); ascii(bext, 256, originator, 32);
  const iso = date.toISOString();
  ascii(bext, 320, iso.slice(0, 10)); ascii(bext, 330, iso.slice(11, 19));
  const ref = Math.round(startSecs * rate);
  bext.setUint32(338, ref % 0x100000000, true); bext.setUint32(342, Math.floor(ref / 0x100000000), true);
  bext.setUint16(346, 1, true); // version 1 (no loudness fields filled)
  ascii(bext, 602, history);

  const data = [];
  // A Blob of silence, so the WAV refers to it for every gap rather than copying it: a
  // long programme's silence would otherwise be copied, the page waiting, as the WAV is made.
  const silence = new Blob([new Uint8Array(Math.min(SILENCE, Math.max(bytes, 1)))]);
  const gap = (n) => { for (; n > 0; n -= silence.size) data.push(n >= silence.size ? silence : silence.slice(0, n)); };
  let at = 0; // sample position
  for (const t of takes) {
    const from = Math.max(at, Math.round(t.start * rate));
    if (from >= total) continue;
    gap((from - at) * 3);
    const count = t.samples ? t.samples.length : (t.pcm.byteLength ?? t.pcm.size) / 3;
    const keep = Math.min(count, total - from);
    if (keep > 0) data.push(t.samples ? to24(t.samples.subarray(0, keep)) : t.pcm.slice(0, keep * 3));
    at = from + Math.max(keep, 0);
  }
  gap((total - at) * 3);

  const parts = [...chunk('fmt ', fmt.buffer), ...chunk('bext', bext.buffer),
    ...(note ? chunk(NOTE, new TextEncoder().encode(JSON.stringify(note))) : []), ...chunk('data', new Blob(data))];

  if (markers.length) {
    const cue = new DataView(new ArrayBuffer(4 + markers.length * 24));
    cue.setUint32(0, markers.length, true);
    const labels = [];
    markers.forEach((m, i) => {
      const o = 4 + i * 24, pos = Math.round(m.at * rate);
      cue.setUint32(o, i + 1, true); cue.setUint32(o + 4, pos, true); ascii(cue, o + 8, 'data');
      cue.setUint32(o + 12, 0, true); cue.setUint32(o + 16, 0, true); cue.setUint32(o + 20, pos, true);
      const text = new TextEncoder().encode(m.label.slice(0, 200) + '\0');
      const body = new Uint8Array(4 + text.length); new DataView(body.buffer).setUint32(0, i + 1, true); body.set(text, 4);
      labels.push(...chunk('labl', body));
    });
    parts.push(...chunk('cue ', cue.buffer));
    const adtl = new Blob(['adtl', ...labels]);
    parts.push(...chunk('LIST', adtl));
  }

  const size = parts.reduce((n, p) => n + (p.byteLength ?? p.size), 4);
  const head = new DataView(new ArrayBuffer(12));
  ascii(head, 0, 'RIFF'); head.setUint32(4, size, true); ascii(head, 8, 'WAVE');
  return new Blob([head.buffer, ...parts], { type: 'audio/wav' });
}

// The chunks of a RIFF WAVE file: [{ id, at, len }], at being where the chunk's body
// starts. Reads only their headers, so a long WAV isn't loaded. Null if it isn't a WAV.
async function chunks(file) {
  const bytes = async (o, n) => new Uint8Array(await file.slice(o, o + n).arrayBuffer());
  const id = (b, o) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  try {
    const head = await bytes(0, 12);
    if (head.length < 12 || !['RIFF', 'RF64', 'BW64'].includes(id(head, 0)) || id(head, 8) !== 'WAVE') return null;
    const out = [];
    let long = null; // a file over 4 GB: its data chunk's real length
    for (let o = 12, i = 0; o + 8 <= file.size && i < 64; i++) {
      const h = await bytes(o, 8), short = new DataView(h.buffer).getUint32(4, true), name = id(h, 0);
      if (name === 'ds64') { const d = new DataView((await bytes(o + 8, 16)).buffer); long = d.getUint32(8, true) + d.getUint32(12, true) * 0x100000000; }
      const len = name === 'data' && short === 0xffffffff && long != null ? long : short;
      out.push({ id: name, at: o + 8, len });
      o += 8 + len + (len % 2);
    }
    return out;
  } catch { return null; }
}
const json = async (file, c) => JSON.parse(new TextDecoder().decode(await file.slice(c.at, c.at + c.len).arrayBuffer()));

// The script a narration WAV was recorded against, or null for any other file. Reads
// only the chunk headers and that chunk, so a long WAV isn't loaded.
export async function readNote(file) {
  try {
    const c = (await chunks(file))?.find((x) => x.id === NOTE);
    const note = c && await json(file, c);
    return note?.scribecueNarration && Array.isArray(note.blocks) ? note : null;
  } catch { return null; }
}

// Where a narration WAV's sound is: { at, len, rate } in bytes and samples a second.
// Reads only the headers. Throws unless it's mono 24-bit PCM, as Record mode makes it.
export async function narrationSound(file) {
  const all = await chunks(file);
  const fmt = all?.find((x) => x.id === 'fmt '), data = all?.find((x) => x.id === 'data');
  if (!fmt || !data) throw new Error('it isn’t a WAV file');
  const f = new DataView(await file.slice(fmt.at, fmt.at + 16).arrayBuffer());
  if (f.getUint16(0, true) !== 1 || f.getUint16(2, true) !== 1 || f.getUint16(14, true) !== 24) throw new Error('it isn’t a narration WAV from Record mode');
  return { at: data.at, len: Math.min(data.len, file.size - data.at), rate: f.getUint32(4, true) };
}

// Any WAV's sound, such as one from a DAW: { at, len } in bytes, { rate, channels, bits,
// float } of its samples, its length in secs, and stamp, the timestamp of a Broadcast WAV in
// seconds since midnight, or null if it has none. Reads only the headers. Takes WAVs over
// 4 GB too (RF64 and BW64, which keep their real length in a chunk of their own).
export async function wavInfo(file) {
  const all = await chunks(file);
  const fmt = all?.find((x) => x.id === 'fmt '), data = all?.find((x) => x.id === 'data');
  if (!fmt || !data) throw new Error('it isn’t a WAV file');
  const view = async (c, n) => new DataView(await file.slice(c.at, c.at + Math.min(c.len, n)).arrayBuffer());
  const f = await view(fmt, 40), channels = f.getUint16(2, true), rate = f.getUint32(4, true), bits = f.getUint16(14, true);
  // 0xFFFE says the kind of sample is further on.
  const kind = f.getUint16(0, true) === 0xfffe && f.byteLength >= 26 ? f.getUint16(24, true) : f.getUint16(0, true);
  const float = kind === 3;
  if (!(kind === 1 && [16, 24, 32].includes(bits)) && !(float && [32, 64].includes(bits))) throw new Error('its sound is compressed, or in a format Scribecue can’t read. Export it as 24-bit WAV');
  if (!channels || rate < 8000) throw new Error('the file is damaged');
  const frame = channels * bits / 8, len = Math.floor(Math.min(data.len || Infinity, file.size - data.at) / frame) * frame;
  if (!len) throw new Error('there’s no sound in it');
  const b = all.find((x) => x.id === 'bext'), h = b && b.len >= 346 ? await view(b, 346) : null;
  return { at: data.at, len, rate, channels, bits, float, secs: len / frame / rate,
    stamp: h ? (h.getUint32(338, true) + h.getUint32(342, true) * 0x100000000) / rate : null };
}

// A take kept in a session folder carries its own details, in a chunk after its sound, so
// the session can be rebuilt from its WAVs. Players and DAWs skip chunks they don't know.
const TAKE = 'sctk';

// wav: a take's WAV, as wav24 makes it. note: its details. Returns a Blob.
export async function withTakeNote(wav, note) {
  const head = new DataView(await wav.slice(0, WAV24_HEADER).arrayBuffer());
  const len = head.getUint32(40, true), pad = len % 2;
  const body = chunk(TAKE, new TextEncoder().encode(JSON.stringify(note)));
  const extra = pad + body.reduce((n, p) => n + p.byteLength, 0);
  head.setUint32(4, 36 + len + extra, true);
  return new Blob([head.buffer, wav.slice(WAV24_HEADER, WAV24_HEADER + len), ...(pad ? [new Uint8Array(1)] : []), ...body], { type: 'audio/wav' });
}

// A take's details, as withTakeNote kept them, or null.
export async function readTakeNote(file) {
  try {
    const c = (await chunks(file))?.find((x) => x.id === TAKE);
    const note = c && await json(file, c);
    return note && typeof note === 'object' ? note : null;
  } catch { return null; }
}

// A take's WAV as wav24 made it, without the chunk withTakeNote adds: the rest of Scribecue
// reads the sound from WAV24_HEADER to the end.
export async function plainTake(file) {
  const head = new DataView(await file.slice(0, WAV24_HEADER).arrayBuffer());
  const len = Math.min(head.getUint32(40, true), file.size - WAV24_HEADER);
  if (head.getUint32(4, true) === 36 + len) return file;
  head.setUint32(4, 36 + len, true);
  return new Blob([head.buffer, file.slice(WAV24_HEADER, WAV24_HEADER + len)], { type: 'audio/wav' });
}
