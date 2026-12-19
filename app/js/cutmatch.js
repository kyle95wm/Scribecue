// Fits a script to a new cut of its video, by sound: where each stretch of the old version
// is in the new one. Each version is boiled down to a print every 16 ms, 32 bits that say how
// the sound is changing across 33 bands (after Haitsma and Kalker), so two hours is a couple
// of megabytes and a different codec or level hardly shows. No DOM here: the prints are made
// and matched in wave-worker.js.

export const PRINT_RATE = 8000;
const SIZE = 2048, HOP = 128, BANDS = 33, LOW = 200, HIGH = 3000;
export const HOP_SECS = HOP / PRINT_RATE;
const QUIET = 1e-4; // RMS: −80 dB, as good as silence

// Takes samples at PRINT_RATE, in order, and keeps the prints. Print i is the sound around
// i * HOP_SECS + half a window; both versions are the same, so that cancels out.
export function createPrints() {
  const ring = new Float32Array(SIZE), re = new Float64Array(SIZE / 2), im = new Float64Array(SIZE / 2);
  const win = Float64Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / SIZE));
  const edges = Array.from({ length: BANDS + 1 }, (_, i) => Math.round(LOW * (HIGH / LOW) ** (i / BANDS) * SIZE / PRINT_RATE));
  for (let i = 1; i <= BANDS; i++) edges[i] = Math.max(edges[i], edges[i - 1] + 1);
  const fft = realFft(SIZE);
  let bits = new Uint32Array(4096), n = 0, at = 0, due = SIZE, last = new Float64Array(BANDS), now = new Float64Array(BANDS), fresh = true;
  const frame = () => {
    let sum = 0;
    for (let i = 0; i < SIZE; i++) { const v = ring[(at + i) & (SIZE - 1)]; sum += v * v; }
    if (n === bits.length) { const b = new Uint32Array(n * 2); b.set(bits); bits = b; }
    if (Math.sqrt(sum / SIZE) < QUIET) { bits[n++] = 0; fresh = true; return; } // 0: nothing to go by
    for (let i = 0; i < SIZE / 2; i++) {
      re[i] = ring[(at + 2 * i) & (SIZE - 1)] * win[2 * i];
      im[i] = ring[(at + 2 * i + 1) & (SIZE - 1)] * win[2 * i + 1];
    }
    fft(re, im, edges, now);
    let h = 0;
    if (!fresh) for (let b = 0; b < BANDS - 1; b++) if (now[b] - now[b + 1] - (last[b] - last[b + 1]) > 0) h |= 1 << b;
    bits[n++] = h >>> 0;
    [last, now] = [now, last];
    fresh = false;
  };
  return {
    add(x) {
      for (let i = 0; i < x.length; i++) {
        ring[at] = x[i];
        at = (at + 1) & (SIZE - 1);
        if (--due === 0) { due = HOP; frame(); }
      }
    },
    done: () => bits.slice(0, n),
  };
}

// The power in each band, from SIZE real samples packed as SIZE / 2 complex ones.
function realFft(size) {
  const n = size / 2, rev = new Uint32Array(n), cos = new Float64Array(n), sin = new Float64Array(n), bitsN = Math.log2(n);
  for (let i = 0; i < n; i++) {
    let r = 0;
    for (let b = 0; b < bitsN; b++) if (i >> b & 1) r |= 1 << (bitsN - 1 - b);
    rev[i] = r;
    cos[i] = Math.cos(-2 * Math.PI * i / size); sin[i] = Math.sin(-2 * Math.PI * i / size);
  }
  return (re, im, edges, out) => {
    for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let len = 2; len <= n; len <<= 1) {
      const half = len >> 1, step = size / len;
      for (let i = 0; i < n; i += len) for (let k = 0; k < half; k++) {
        const wr = cos[k * step], wi = sin[k * step], a = i + k, b = a + half;
        const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
      }
    }
    for (let b = 0; b < out.length; b++) {
      let p = 1e-12;
      for (let k = edges[b]; k < edges[b + 1]; k++) {
        const j = n - k, er = (re[k] + re[j]) / 2, ei = (im[k] - im[j]) / 2, or = (im[k] + im[j]) / 2, oi = (re[j] - re[k]) / 2;
        const xr = er + or * cos[k] - oi * sin[k], xi = ei + or * sin[k] + oi * cos[k];
        p += xr * xr + xi * xi;
      }
      out[b] = Math.log(p);
    }
  };
}

const ones = (v) => { v -= v >>> 1 & 0x55555555; v = (v & 0x33333333) + (v >>> 2 & 0x33333333); return Math.imul(v + (v >>> 4) & 0x0f0f0f0f, 0x01010101) >>> 24; };

const WINDOW = 250, EVERY = 60; // prints: places are looked for in 4 s of sound, every second
const MOST = 300; // places to choose between
const STEP = 8; // prints at a time, when choosing
const SAME = 0.36; // less of a print than this different, and it's the same sound
const SWITCH = 12; // how much better another place must be, in whole prints
const ALONE = 10; // seconds: less than this found out of order is the same music, not the scene

// Where each stretch of `old` is in `next` (prints of each): [{ a, z, by }], in seconds of the
// old version, in order. A time t in it is at t + by in the new one.
export function matchCuts(old, next, progress = () => {}) {
  // Where each print is in the new version, as chains in a table.
  const BITS = 20, head = new Int32Array(1 << BITS).fill(-1), chain = new Int32Array(next.length);
  const slot = (h) => Math.imul(h, 0x9e3779b1) >>> (32 - BITS);
  for (let i = next.length - 1; i >= 0; i--) if (next[i]) { const s = slot(next[i]); chain[i] = head[s]; head[s] = i; }
  const differ = (by, from, to) => {
    let e = 0, n = 0;
    for (let i = Math.max(from, -by); i < to && i + by < next.length; i++) if (old[i] && next[i + by]) { e += ones(old[i] ^ next[i + by]); n++; }
    return n > (to - from) / 4 ? e / 32 / n : 0.5;
  };
  const found = new Map(); // place (prints to add) -> how many seconds' worth agree
  let guess = null;
  for (let w = 0; w < old.length; w += EVERY) {
    const to = Math.min(old.length, w + WINDOW);
    if (guess != null && differ(guess, w, to) < 0.2) { found.set(guess, found.get(guess) + 1); continue; }
    const votes = new Map();
    for (let i = w; i < to; i++) {
      if (!old[i]) continue;
      for (let b = -1; b < 32; b++) { // as it is, and with any one bit different
        const h = b < 0 ? old[i] : (old[i] ^ 1 << b) >>> 0;
        for (let j = head[slot(h)], most = 60; j >= 0 && most--; j = chain[j]) if (next[j] === h) votes.set(j - i, (votes.get(j - i) || 0) + 1);
      }
    }
    const top = [...votes].sort((x, y) => y[1] - x[1]).slice(0, 12);
    let best = null, least = 0.34;
    for (const [by] of top) for (let d = -1; d <= 1; d++) { const e = differ(by + d, w, to); if (e < least) { least = e; best = by + d; } }
    if (best != null) { found.set(best, (found.get(best) || 0) + 1); guess = best; }
    if (w % (EVERY * 100) === 0) progress(0.6 * w / old.length);
  }
  const places = [];
  for (const [by] of [...found].sort((x, y) => y[1] - x[1])) if (places.length < MOST && !places.some((p) => Math.abs(p - by) < 2)) places.push(by);
  if (!places.length) return [];
  // The best way through: each stretch at one of those places, or at none.
  const K = places.length, N = Math.ceil(old.length / STEP), stay = new Uint8Array(N * (K + 1)), from = new Int32Array(N), score = new Float64Array(K + 1);
  for (let s = 0; s < N; s++) {
    let top = 0;
    for (let k = 1; k <= K; k++) if (score[k] > score[top]) top = k;
    from[s] = top;
    const jump = score[top] - SWITCH;
    for (let k = 0; k <= K; k++) {
      let gain = 0;
      if (k < K) for (let i = s * STEP; i < Math.min(old.length, (s + 1) * STEP); i++) {
        if (!old[i]) continue;
        const j = i + places[k];
        gain += j < 0 || j >= next.length ? SAME - 0.5 : next[j] ? SAME - ones(old[i] ^ next[j]) / 32 : SAME - 0.5;
      }
      if (score[k] >= jump) stay[s * (K + 1) + k] = 1; else score[k] = jump;
      score[k] += gain;
    }
    if (s % 2000 === 0) progress(0.6 + 0.4 * s / N);
  }
  let k = 0;
  for (let i = 1; i <= K; i++) if (score[i] > score[k]) k = i;
  let runs = [];
  for (let s = N - 1; s >= 0; s--) {
    const r = runs[0];
    if (r?.k === k) r.a = s * STEP; else runs.unshift({ k, a: s * STEP, z: Math.min(old.length, (s + 1) * STEP) });
    if (!stay[s * (K + 1) + k]) k = from[s];
  }
  runs = runs.filter((r) => r.k < K).map((r) => ({ a: r.a, z: r.z, by: places[r.k] })).filter((r) => differ(r.by, r.a, r.z) < SAME - 0.02);
  // One stretch of the new version can't be two of the old: the longer keeps it. A short one
  // out of order is most likely music used twice.
  const len = (r) => r.z - r.a, secs = (p) => p * HOP_SECS, main = [];
  for (const r of [...runs].sort((x, y) => len(y) - len(x))) {
    if (main.some((m) => Math.min(m.z + m.by, r.z + r.by) - Math.max(m.a + m.by, r.a + r.by) > len(r) / 2)) continue;
    if (secs(len(r)) < ALONE && main.some((m) => (m.a < r.a) !== (m.a + m.by < r.a + r.by))) continue;
    main.push(r);
  }
  // Closer than a print: where the difference is least, between prints.
  const exact = (r) => {
    const e = [-2, -1, 0, 1, 2].map((d) => differ(r.by + d, r.a, r.z)), m = e.indexOf(Math.min(...e));
    if (m === 0 || m === 4) return r.by + m - 2;
    const bend = e[m - 1] - 2 * e[m] + e[m + 1]; // a V, more than a curve
    const lean = (e[m - 1] - e[m + 1]) / 2 / Math.max(Math.max(e[m - 1], e[m + 1]) - e[m], 1e-9);
    return r.by + m - 2 + (bend > 0 ? Math.max(-0.5, Math.min(0.5, lean)) : 0);
  };
  progress(1);
  // Print i's sound is centred half a window on.
  const mid = SIZE / 2 / PRINT_RATE;
  return main.sort((x, y) => x.a - y.a).map((r) => ({ a: r.a ? secs(r.a) + mid : 0, z: secs(r.z) + (r.z === old.length ? 2 * mid : mid), by: secs(exact(r)), differ: differ(r.by, r.a, r.z) }));
}

const FUZZ = 0.3; // seconds: where a cut falls is known about this well
const HOLD = 0.5; // seconds of a block that must be left for it to stay

// What became of the old version: from matchCuts' runs, each version's length, and a frame's.
// parts: the stretches that stayed, [{ a, z, by }]. They meet wherever nothing was taken out,
// and one that's there to the end has no end, for a picture that runs past its sound.
// gone: stretches of the old version that aren't in the new one, [{ a, z, at }], at being
// where the cut is in the new one. swapped: those with something else in their place, [{ a, z,
// to: { a, z } }]. sound: those still there as long as before, but with other sound, [{ a, z }].
// added: stretches of the new version with nothing from the old, [{ a, z }].
export function planCut(runs, was, now, frame = 0) {
  const gone = [], swapped = [], sound = [], parts = [];
  for (const r of runs) {
    const whole = frame ? Math.round(r.by / frame) * frame : r.by; // cuts are whole frames, and no finer than it's measured
    const p = { a: r.a, z: Math.min(r.z, was), by: frame && Math.abs(whole - r.by) < 0.004 ? whole : Math.round(r.by * 1000) / 1000 }, o = parts.at(-1);
    if (o && Math.abs(o.by - p.by) < 0.006) {
      if (p.a - o.z > 1) sound.push({ a: o.z, z: p.a });
      o.z = p.z;
    } else parts.push(p);
  }
  if (!parts.length) return { parts, gone, swapped, sound, added: [] };
  if (parts[0].a < FUZZ) parts[0].a = 0; else gone.push({ a: 0, z: parts[0].a, at: Math.max(0, parts[0].a + parts[0].by) });
  for (let i = 1; i < parts.length; i++) {
    const p = parts[i - 1], q = parts[i], left = q.a - p.z, room = left + q.by - p.by;
    if (left < FUZZ) p.z = q.a = (p.z + q.a) / 2; // only added to, or moved
    else if (Math.abs(room) < FUZZ) { // taken out: exactly as much as the rest moved back
      const cut = p.by - q.by, a = (p.z + q.a - cut) / 2;
      p.z = a; q.a = a + cut;
      gone.push({ a, z: q.a, at: a + p.by });
    } else if (room > 0) swapped.push({ a: p.z, z: q.a, to: { a: p.z + p.by, z: q.a + q.by } });
    else gone.push({ a: p.z, z: q.a, at: p.z + p.by });
  }
  const last = parts.at(-1);
  if (was - last.z < FUZZ) last.z = Infinity; else gone.push({ a: last.z, z: was, at: last.z + last.by });
  // Whatever of the new version none of it reaches.
  const added = [];
  let at = 0;
  for (const p of [...parts].sort((x, y) => x.a + x.by - y.a - y.by)) {
    if (p.a + p.by - at >= FUZZ) added.push({ a: at, z: p.a + p.by });
    at = Math.max(at, Math.min(p.z, was) + p.by);
  }
  if (now - at >= FUZZ) added.push({ a: at, z: now });
  return { parts, gone, swapped, sound, added };
}

const inPart = (plan, t) => plan.parts.find((p) => t >= p.a - 1e-6 && t <= p.z + 1e-6);
// Where a time is in the new version. One that was cut is where the cut is.
export function timeInCut(plan, t) {
  const p = inPart(plan, t);
  if (p) return Math.max(0, t + p.by);
  const s = plan.swapped.find((x) => t >= x.a && t <= x.z);
  if (s) return s.to.a + (t - s.a) * (s.to.z - s.to.a) / (s.z - s.a);
  return Math.max(0, (plan.gone.find((x) => t >= x.a && t <= x.z) || { at: t + (plan.parts.at(-1)?.by || 0) }).at);
}
// Blocks in the new version, each { start, end, why }, in the order given. why: null when it
// just moved; 'gone' when its scene isn't there (start is the cut); or what to check: 'cut'
// when the cut goes through it, 'sound' when the sound under it changed, or 'swapped' when
// something else is in its place.
export function blocksInCut(plan, blocks, now = Infinity) {
  const out = blocks.map((b) => {
    const len = b.end - b.start, over = (p) => Math.min(p.z, b.end) - Math.max(p.a, b.start);
    const p = plan.parts.length ? plan.parts.reduce((x, y) => (over(y) > over(x) ? y : x)) : null;
    const lost = p ? len - Math.max(0, over(p)) : len;
    if (p && over(p) >= Math.min(HOLD, len * 0.5)) {
      const start = Math.max(0, Math.max(b.start, lost > 0.1 ? p.a : b.start) + p.by);
      const other = plan.sound.some((s) => Math.min(s.z, b.end) - Math.max(s.a, b.start) > len / 2);
      return { start, end: start + len, why: lost > 0.1 ? 'cut' : other ? 'sound' : null };
    }
    const s = plan.swapped.find((x) => Math.min(x.z, b.end) - Math.max(x.a, b.start) > 0);
    if (s && s.to.z - s.to.a >= HOLD) {
      const start = Math.min(timeInCut(plan, Math.max(b.start, s.a)), s.to.z - HOLD);
      return { start, end: Math.min(start + len, Math.max(s.to.z, start + HOLD)), why: 'swapped' };
    }
    const at = timeInCut(plan, (b.start + b.end) / 2);
    return { start: at, end: at, why: 'gone' };
  });
  // One kept past a cut ends where the next block starts, or the video does.
  const kept = out.filter((b) => b.why !== 'gone').sort((x, y) => x.start - y.start);
  kept.forEach((b, i) => {
    const stop = Math.min(now, kept[i + 1]?.start ?? Infinity);
    if (b.why && b.end > stop && stop - b.start >= HOLD) b.end = stop;
  });
  return out;
}
// Stretches, such as no-go zones and scenes, in the new version: each in as many pieces as it's
// now in, [[{ start, end }]], in the order given. None: it was cut.
export function stretchesInCut(plan, list) {
  return list.map((s) => {
    const bits = [...plan.parts.map((p) => ({ a: p.a, z: p.z, to: p.a + p.by, end: p.z + p.by })), ...plan.swapped.map((x) => ({ a: x.a, z: x.z, to: x.to.a, end: x.to.z, all: true }))]
      .flatMap((p) => {
        const a = Math.max(p.a, s.start), z = Math.min(p.z, s.end);
        if (z - a < 0.05) return [];
        return [p.all ? { start: p.to, end: p.end } : { start: Math.max(0, p.to + a - p.a), end: p.to + z - p.a }];
      }).sort((x, y) => x.start - y.start);
    return bits.reduce((out, b) => {
      const o = out.at(-1);
      if (o && b.start - o.end < FUZZ) o.end = Math.max(o.end, b.end); else out.push(b);
      return out;
    }, []);
  });
}
