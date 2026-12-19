// Takes recorded in another DAW, from one WAV with each line where it belongs: finding the
// takes in it, which block each is for, and reading each one out. The file is read in pieces,
// so a long programme is never held in memory. Every line keeps the place it had in the DAW:
// only where the whole file begins can change (see origins). Used by takeimport-worker.js and
// record.js.
import { slots, prevEnd, overrun, judgePeak, peakDb, RATE } from './recording.js';
import { to24 } from './bwf.js';

export const WIN = 0.01;            // seconds in a window of levels
const EMPTY = 1e-4;                 // −80 dBFS: below it there's no clip there, only silence or dither
const CLIP_GAP = 0.05;              // silence shorter than this doesn't end a clip
const PAUSE = 0.25;                 // words closer together than this are one stretch of speech
const BLIP = 0.08;                  // a shorter sound is a click, not a word
const NEAR = 1;                     // how far outside its block a line may be, with no overlap
const SPILL = 0.6;                  // a pause this short can be inside a reading that runs over
const SHARE = 0.4;                  // how much of a block must be read before a stretch counts as its reading
const PAD = 0.3;                    // quiet kept around a take, where there is some

// ---- the samples

// Reads interleaved samples as channels of floats. fmt: { bits, float, channels }, as wavInfo
// in bwf.js gives. bytes: a whole number of frames. Returns one Float32Array a channel.
export function readFrames(bytes, { bits, float, channels }) {
  const size = bits / 8, n = Math.floor(bytes.length / (size * channels));
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const read = float ? (bits === 64 ? (o) => v.getFloat64(o, true) : (o) => v.getFloat32(o, true))
    : bits === 16 ? (o) => v.getInt16(o, true) / 0x8000
      : bits === 24 ? (o) => ((bytes[o] | (bytes[o + 1] << 8) | (bytes[o + 2] << 16)) << 8 >> 8) / 0x800000
        : (o) => v.getInt32(o, true) / 0x80000000;
  return Array.from({ length: channels }, (_, c) => {
    const out = new Float32Array(n);
    for (let i = 0, o = c * size; i < n; i++, o += size * channels) out[i] = read(o);
    return out;
  });
}

// The loudest sample in each window of each channel. push(bytes): whole frames. end():
// { levels, use }: the levels of the channels with sound in them, and which those are. A mono
// voice on one side of a stereo file is read from that side alone, so it isn't made quieter.
export function createLevels(fmt) {
  const W = Math.round(fmt.rate * WIN);
  const lv = Array.from({ length: fmt.channels }, () => new Float32Array(1 << 14));
  let pos = 0;
  return {
    push(bytes) {
      const chans = readFrames(bytes, fmt), n = chans[0].length;
      const need = Math.ceil((pos + n) / W);
      chans.forEach((x, c) => {
        let a = lv[c];
        if (need > a.length) { const b = new Float32Array(Math.max(need, a.length * 2)); b.set(a); a = lv[c] = b; }
        for (let i = 0; i < n; i++) { const s = Math.abs(x[i]), w = Math.floor((pos + i) / W); if (s > a[w]) a[w] = s; }
      });
      pos += n;
    },
    end() {
      const n = Math.ceil(pos / W), top = lv.map((a) => a.reduce((m, x) => Math.max(m, x), 0)), max = Math.max(...top);
      const use = top.flatMap((t, c) => (t > max / 1000 ? [c] : []));
      const levels = new Float32Array(n);
      for (const c of use) for (let w = 0; w < n; w++) if (lv[c][w] > levels[w]) levels[w] = lv[c][w];
      return { levels, use };
    },
  };
}

// The stretches of speech in a file, from its levels: [{ a, z, clip }] in seconds, clip
// being the { a, z } of the clip it's in. Clips are apart by exact silence, as a DAW leaves
// between them. A file with room tone all through is one clip, split at its pauses.
export function speech(levels) {
  const clips = [], gapW = Math.round(CLIP_GAP / WIN);
  for (let w = 0; w < levels.length; w++) {
    if (levels[w] < EMPTY) continue;
    const last = clips.at(-1);
    if (last && w - last.z <= gapW) last.z = w + 1; else clips.push({ a: w, z: w + 1 });
  }
  const out = [];
  for (const c of clips) {
    const sorted = levels.slice(c.a, c.z).sort(), room = sorted[Math.floor(sorted.length * 0.1)], top = sorted.at(-1);
    // Quiet is 12 dB above the room, as in silenceEnds, but within 24 dB of the loudest.
    const floor = Math.max(10 ** (-45 / 20), Math.min(room * 4, top * 10 ** (-24 / 20)));
    const clip = { a: c.a * WIN, z: c.z * WIN }, runs = [];
    for (let w = c.a; w < c.z; w++) {
      if (levels[w] < floor) continue;
      const last = runs.at(-1);
      if (last && w - last.z < PAUSE / WIN) last.z = w + 1; else runs.push({ a: w, z: w + 1 });
    }
    for (const r of runs) if ((r.z - r.a) * WIN >= BLIP) out.push({ a: r.a * WIN, z: r.z * WIN, clip });
  }
  return out;
}

// ---- where the file begins

const median = (list) => [...list].sort((a, z) => a - z)[Math.floor(list.length / 2)];
// How far each stretch starts from the block nearest to it, for those within a second.
function misses(runs, blocks, origin) {
  const out = [];
  let k = 0;
  for (const r of runs) {
    const t = r.a + origin;
    while (k + 1 < blocks.length && Math.abs(blocks[k + 1].start - t) <= Math.abs(blocks[k].start - t)) k++;
    if (blocks.length && Math.abs(blocks[k].start - t) < NEAR) out.push({ t, d: t - blocks[k].start, k });
  }
  return out;
}
const hits = (runs, blocks, origin) => new Set(misses(runs, blocks, origin).map((m) => m.k)).size;

// The shift that puts the most stretches at the start of a block, or null if none does it
// for most of them. For a file trimmed to its first take, or with a wrong timestamp.
export function bestShift(runs, blocks) {
  if (runs.length < 3 || blocks.length < 3) return null;
  const bins = new Map(), size = 0.25;
  for (const r of runs) for (const b of blocks) { const k = Math.round((b.start - r.a) / size); bins.set(k, (bins.get(k) || 0) + 1); }
  let best = null, n = 0;
  for (const k of bins.keys()) { const s = (bins.get(k - 1) || 0) + bins.get(k) + (bins.get(k + 1) || 0); if (s > n) { n = s; best = k; } }
  const near = [];
  for (const r of runs) for (const b of blocks) { const d = b.start - r.a; if (Math.abs(d - best * size) <= size * 1.5) near.push(d); }
  const shift = Math.round(median(near) * 1000) / 1000;
  const count = new Set(near.length ? misses(runs, blocks, shift).filter((m) => Math.abs(m.d) <= size * 1.5).map((m) => m.k) : []).size;
  return count >= 3 && count >= Math.min(runs.length, blocks.length) * 0.6 ? shift : null;
}

// Where the file could begin, in seconds of the video: [{ id, at }], the likeliest first.
// stamp: its timestamp, as seconds since midnight, or null. start: the programme's start
// timecode, likewise. playhead: for the narrator to say it themselves. The timestamp is
// believed unless it puts the lines nowhere near the blocks; so is a file from the start of
// the video. Lining it up with the blocks is only offered when both miss.
export function origins({ runs, blocks, stamp = null, start = 0, playhead = 0 }) {
  const list = [...(stamp != null ? [{ id: 'stamp', at: stamp - start }] : []), { id: 'video', at: 0 }]
    .filter((o, i, all) => all.findIndex((p) => Math.abs(p.at - o.at) < 0.02) === i);
  const most = Math.max(1, Math.min(runs.length, blocks.length) / 2);
  const score = (o) => hits(runs, blocks, o.at);
  let first = list.find((o) => score(o) >= most) || null;
  if (!first) {
    const at = bestShift(runs, blocks);
    if (at != null && !list.some((o) => Math.abs(o.at - at) < 0.02)) { first = { id: 'blocks', at }; list.push(first); }
  }
  first ||= list.reduce((a, b) => (score(b) > score(a) ? b : a));
  if (!list.some((o) => Math.abs(o.at - playhead) < 0.02)) list.push({ id: 'playhead', at: playhead });
  return [first, ...list.filter((o) => o !== first)];
}

// How much later the lines land by the end than at the start, in seconds, or 0: a DAW set to
// another frame rate stretches the whole programme.
export function drift(runs, blocks, origin) {
  const m = misses(runs, blocks, origin), n = Math.floor(m.length / 3);
  if (n < 4) return 0;
  const d = median(m.slice(-n).map((x) => x.d)) - median(m.slice(0, n).map((x) => x.d));
  return Math.abs(d) > 0.4 ? d : 0;
}

// ---- which block each take is for

// runs: from speech(), in the file's time. levels: for finding the quietest place to cut.
// Returns { takes: [{ block, a, z, cut?, over? }], loose: [{ a, z }] }, a and z in the file's
// time: takes in order, cut if one was cut from the next with no pause between them, over as
// overrun() says; loose is sound near no block.
export function matchTakes({ runs, levels, blocks, origin = 0, grace, zones = [] }) {
  const sl = slots(blocks, grace, zones).map((s) => ({ ...s, stopAt: s.hold ? s.mark : s.end }));
  const over = (r, i) => Math.min(r.z + origin, sl[i].stopAt) - Math.max(r.a + origin, sl[i].start);
  // The quietest window near time t (the video's), in the file's time.
  const quiet = (t, lo, hi) => {
    const from = Math.max(lo, t - origin - 0.5), to = Math.min(hi, t - origin + 0.5);
    let best = t - origin, m = Infinity;
    for (let w = Math.ceil(from / WIN); w < to / WIN; w++) if (levels[w] < m) { m = levels[w]; best = (w + 0.5) * WIN; }
    return best;
  };
  const bits = [];
  for (const r of runs) {
    const on = sl.flatMap((s, i) => (over(r, i) > 0 ? [i] : []));
    if (!on.length) {
      const away = (i) => Math.max(sl[i].start - (r.z + origin), r.a + origin - sl[i].stopAt);
      let k = -1;
      for (let i = 0; i < sl.length; i++) if (away(i) <= NEAR && (k < 0 || away(i) < away(k))) k = i;
      bits.push({ ...r, block: k });
      continue;
    }
    const best = on.reduce((a, b) => (over(r, b) > over(r, a) ? b : a));
    // Read straight on into other blocks: cut where each begins, if most of it is read here.
    const all = on.filter((i) => i === best || over(r, i) >= SHARE * (blocks[i].end - blocks[i].start));
    let a = r.a;
    all.forEach((i, k) => {
      const z = k + 1 < all.length ? quiet(sl[all[k + 1]].start, a + BLIP, r.z - BLIP) : r.z;
      bits.push({ a, z, clip: r.clip, block: i, ...(k ? { cut: true } : {}) });
      a = z;
    });
  }
  // The end of a reading that ran over, after a short pause, is still that reading: it's in
  // the same clip, and too little of the next block is read there to be its own.
  for (let k = 1; k < bits.length; k++) {
    const b = bits[k], p = bits[k - 1];
    if (b.block < 0 || p.block < 0 || b.block === p.block || b.cut || b.clip !== p.clip || b.a - p.z > SPILL) continue;
    const read = bits.filter((x) => x.block === b.block && x.clip === b.clip).reduce((n, x) => n + x.z - x.a, 0);
    const elsewhere = bits.some((x) => x.block === b.block && x.clip !== b.clip);
    const len = blocks[b.block].end - blocks[b.block].start;
    if (b.a + origin - sl[b.block].start > 0.02 && read < SHARE * len || elsewhere && read < SHARE * len) b.block = p.block;
  }
  // Everything read for one block, one after another, is one take.
  const groups = [];
  for (const b of bits) {
    const g = groups.at(-1);
    if (g && g.block === b.block && (b.block >= 0 || b.a - g.z < 1)) { g.z = b.z; g.last = b.clip; } else groups.push({ block: b.block, a: b.a, z: b.z, first: b.clip, last: b.clip, cut: b.cut });
  }
  // A little quiet around each, from its own clip, where it reaches no other take, slot or zone.
  const takes = [], loose = [];
  groups.forEach((g, k) => {
    const prev = groups[k - 1], next = groups[k + 1];
    let a = Math.max(g.a - PAD, g.first.a, prev ? (prev.z + g.a) / 2 : 0, -origin), z = Math.min(g.z + PAD, g.last.z, next ? (next.a + g.z) / 2 : Infinity);
    if (g.block < 0) return loose.push({ a: Math.max(0, a), z });
    const s = sl[g.block];
    a = Math.max(a, Math.min(Math.max(g.a, -origin), prevEnd(sl, g.block) - origin));
    if (!s.hold) z = Math.min(z, Math.max(g.z, s.end - origin));
    if (z - a < BLIP) return; // all of it before the video
    const t = { start: a + origin, duration: z - a };
    takes.push({ block: g.block, a, z, ...(g.cut ? { cut: true } : {}), ...(overrun(t, s, zones) ? { over: overrun(t, s, zones) } : {}) });
  });
  return { takes, loose };
}

// ---- reading a take out

// Samples at another rate, through a low-pass filter, as a recording needs: straight lines
// between samples (as resample in audio.js) would dull it and add noise.
export function convertRate(x, from, to = RATE) {
  if (from === to || !x.length) return x;
  const half = 32, cut = Math.min(1, to / from) * 0.97, step = from / to, reach = half / cut;
  const n = Math.round(x.length * to / from), out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const at = i * step, lo = Math.max(0, Math.ceil(at - reach)), hi = Math.min(x.length - 1, Math.floor(at + reach));
    let sum = 0, gain = 0;
    for (let j = lo; j <= hi; j++) {
      const d = (j - at) * cut, p = Math.PI * d, w = 0.5 + 0.5 * Math.cos(p / half);
      const g = (d ? Math.sin(p) / p : 1) * w;
      sum += x[j] * g; gain += g;
    }
    // At the ends the filter hangs over the edge; elsewhere gain is 1 / cut.
    out[i] = sum / (lo === 0 || hi === x.length - 1 ? Math.max(gain, 0.5 / cut) : 1 / cut);
  }
  return out;
}

// One stretch of the file, a to z in its own time, as Scribecue keeps takes: 48 kHz, mono,
// 24-bit. use: the channels with sound (see createLevels). Returns { pcm, duration, peak }.
export async function readTake(file, fmt, use, a, z) {
  const frame = fmt.channels * fmt.bits / 8, total = Math.floor(fmt.len / frame);
  const from = Math.max(0, Math.round(a * fmt.rate)), to = Math.min(total, Math.round(z * fmt.rate));
  const chans = readFrames(new Uint8Array(await file.slice(fmt.at + from * frame, fmt.at + to * frame).arrayBuffer()), fmt);
  const mono = chans[use[0] ?? 0];
  if (use.length > 1) for (let i = 0; i < mono.length; i++) { let s = 0; for (const c of use) s += chans[c][i]; mono[i] = s / use.length; }
  const x = convertRate(mono, fmt.rate);
  return { pcm: to24(x), duration: x.length / RATE, peak: peakDb(x) };
}

// The loudest level of a stretch, in dBFS, and how it's judged.
export function levelOf(levels, a, z) {
  let m = 0;
  for (let w = Math.floor(a / WIN); w < Math.min(levels.length, Math.ceil(z / WIN)); w++) if (levels[w] > m) m = levels[w];
  const peak = m ? 20 * Math.log10(m) : -Infinity;
  return { peak, judged: judgePeak(peak) };
}
