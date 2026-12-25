// Finds the narrator by comparing two tracks of one programme: the described mix, and the
// original without the narrator. The original is taken out of the mix, following how the mix
// turns it down under the narrator, and wherever sound is left, the narrator is speaking.
// Everything here is plain sums on samples, and runs in trackdiff-worker.js.

export const RATE = 16000;
const SIZE = 1024, HOP = 256, BINS = SIZE / 2 + 1; // 64 ms, every 16 ms
export const FRAME = HOP / RATE;
const LOW = 10, HIGH = 320; // bins that hold speech: about 150 Hz to 5 kHz
const NEAR = 12; // frames either side that a level is worked out over, about 0.2 s
const WIDE = 2; // and bins either side
const MAX_LAG = RATE / 2; // tracks this far apart, half a second, can still be lined up

// ---------------------------------------------------------------- sums

const plans = new Map();
function plan(n) {
  let p = plans.get(n);
  if (!p) {
    const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2), rev = new Uint32Array(n);
    for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n); }
    for (let i = 1, half = n / 2; i < n; i++) rev[i] = (rev[i >> 1] >> 1) | (i & 1 ? half : 0);
    plans.set(n, p = { cos, sin, rev });
  }
  return p;
}
// An FFT in place. n is a power of two.
export function fft(re, im) {
  const n = re.length, { cos, sin, rev } = plan(n);
  for (let i = 0; i < n; i++) {
    const j = rev[i];
    if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len *= 2) {
    const half = len / 2, step = n / len;
    for (let a = 0; a < n; a += len) for (let k = 0, w = 0; k < half; k++, w += step) {
      const i = a + k, j = i + half, xr = re[j] * cos[w] + im[j] * sin[w], xi = im[j] * cos[w] - re[j] * sin[w];
      re[j] = re[i] - xr; im[j] = im[i] - xi; re[i] += xr; im[i] += xi;
    }
  }
}

// How much later `mix` is than `original`, in samples, and how sure that is: the peak of
// their match against the rest of it. Under about 8, it's a guess.
export function lagOf(mix, original) {
  const len = Math.min(mix.length, original.length);
  let n = 1024;
  while (n * 2 <= len && n < 1 << 19) n *= 2;
  if (len < n) return { lag: 0, sure: 0 };
  // Both at once, one as the real part and one as the imaginary, then told apart.
  const re = new Float64Array(n), im = new Float64Array(n);
  for (let i = 0; i < n; i++) { re[i] = mix[i]; im[i] = original[i]; }
  fft(re, im);
  const cr = new Float64Array(n), ci = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const j = (n - k) % n;
    const ar = (re[k] + re[j]) / 2, ai = (im[k] - im[j]) / 2, br = (im[k] + im[j]) / 2, bi = (re[j] - re[k]) / 2;
    const xr = ar * br + ai * bi, xi = ai * br - ar * bi, m = Math.hypot(xr, xi) + 1e-9;
    cr[k] = xr / m; ci[k] = -xi / m; // conjugated, so another FFT is the way back
  }
  fft(cr, ci);
  let best = 0, at = 0, sum = 0;
  const reach = Math.min(MAX_LAG, n / 2 - 1);
  for (let d = -reach; d <= reach; d++) {
    const v = cr[(d + n) % n];
    sum += v * v;
    if (v > best) { best = v; at = d; }
  }
  const rms = Math.sqrt(sum / (2 * reach + 1));
  return { lag: at, sure: rms > 0 ? best / rms : 0 };
}

const window = Float64Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / SIZE));
// Running sums over `reach` either side, along one row of `n`.
function spread(src, n, reach, out) {
  let sum = 0;
  for (let i = 0; i < Math.min(n, reach); i++) sum += src[i];
  for (let i = 0; i < n; i++) {
    if (i + reach < n) sum += src[i + reach];
    if (i - reach > 0) sum -= src[i - reach - 1];
    out[i] = sum;
  }
}

// Takes the original out of the mix. For every 16 ms: { left, kept }, the power of what's
// left, and of the original as it is in the mix. Frame f is centred on f × FRAME.
export function compare(mix, original, lag = 0) {
  const frames = Math.floor(mix.length / HOP) + 1, B = HIGH - LOW, size = frames * B;
  const mr = new Float32Array(size), mi = new Float32Array(size), or = new Float32Array(size), oi = new Float32Array(size);
  const re = new Float64Array(SIZE), im = new Float64Array(SIZE);
  for (let f = 0; f < frames; f++) {
    const s = f * HOP - SIZE / 2;
    for (let i = 0; i < SIZE; i++) { re[i] = (mix[s + i] || 0) * window[i]; im[i] = (original[s + i - lag] || 0) * window[i]; }
    fft(re, im);
    for (let b = 0; b < B; b++) {
      const k = b + LOW, j = SIZE - k, at = b * frames + f;
      mr[at] = (re[k] + re[j]) / 2; mi[at] = (im[k] - im[j]) / 2; or[at] = (im[k] + im[j]) / 2; oi[at] = (re[j] - re[k]) / 2;
    }
  }
  // First, what doesn't change: how each pitch differs all the way through, such as an EQ.
  for (let b = 0; b < B; b++) {
    let xr = 0, xi = 0, p = 1e-9;
    for (let i = b * frames, e = i + frames; i < e; i++) {
      xr += mr[i] * or[i] + mi[i] * oi[i]; xi += mi[i] * or[i] - mr[i] * oi[i]; p += or[i] * or[i] + oi[i] * oi[i];
    }
    xr /= p; xi /= p;
    for (let i = b * frames, e = i + frames; i < e; i++) { const r = or[i]; or[i] = r * xr - oi[i] * xi; oi[i] = r * xi + oi[i] * xr; }
  }
  // Then what does: the programme's level, turned down and up around the narrator.
  const row = [0, 1, 2].map(() => new Float64Array(frames)), sums = [0, 1, 2].map(() => new Float64Array(size));
  for (let b = 0; b < B; b++) {
    const o = b * frames;
    for (let f = 0; f < frames; f++) {
      const i = o + f;
      row[0][f] = mr[i] * or[i] + mi[i] * oi[i]; row[1][f] = mi[i] * or[i] - mr[i] * oi[i]; row[2][f] = or[i] * or[i] + oi[i] * oi[i];
    }
    for (let k = 0; k < 3; k++) spread(row[k], frames, NEAR, sums[k].subarray(o, o + frames));
  }
  const left = new Float32Array(frames), kept = new Float32Array(frames);
  for (let b = 0; b < B; b++) {
    const from = Math.max(0, b - WIDE), to = Math.min(B - 1, b + WIDE);
    for (let f = 0; f < frames; f++) {
      let xr = 0, xi = 0, p = 1e-9;
      for (let c = from; c <= to; c++) { const i = c * frames + f; xr += sums[0][i]; xi += sums[1][i]; p += sums[2][i]; }
      const i = b * frames + f, gr = xr / p, gi = xi / p, kr = or[i] * gr - oi[i] * gi, ki = or[i] * gi + oi[i] * gr;
      left[f] += (mr[i] - kr) ** 2 + (mi[i] - ki) ** 2;
      kept[f] += kr * kr + ki * ki;
    }
  }
  return { left, kept };
}

// ---------------------------------------------------------------- what it means

const dB = (p) => 10 * Math.log10(p + 1e-12);
const QUIET = -35; // dB, of a frame's power: about −60 dBFS, too quiet to say anything about
function levels({ left, kept }) {
  const n = left.length, l = new Float32Array(n), k = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let a = 0, b = 0, c = 0;
    for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { a += left[j]; b += kept[j]; c++; }
    l[i] = dB(a / c); k[i] = dB(b / c);
  }
  return { l, k };
}
const share = (list, at) => { const s = Float32Array.from(list).sort(); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * at))] : -Infinity; };

// How well the tracks match: of the time there's something to hear, the share where the
// original accounts for the mix. Between narration it should, nearly always.
export const CLEAN = -13; // dB: what's left, against the programme, when it does
export function matchOf(powers) {
  const { l, k } = levels(powers);
  let heard = 0, clean = 0, energy = 0;
  for (let i = 0; i < l.length; i++) {
    energy += powers.left[i];
    if (Math.max(l[i], k[i]) < QUIET) continue;
    heard++;
    if (l[i] - k[i] < CLEAN) clean++;
  }
  return { heard: heard * FRAME, clean: heard ? clean / heard : 0, energy };
}

const ON = -4, OFF = -6; // dB, what's left against the programme: where a line starts, and is still going
const UNDER = 26; // and dB under the narrator's loudest
export const JOIN = 0.6; // s: a shorter pause than this is inside a line
const SHORT = 0.35; // s: anything shorter isn't a line
const LONG = 10, BREATH = 0.25; // s: a longer line is split at its longest pause, if it has one

// Where the narrator speaks: [{ start, end }], in seconds.
export function linesOf(powers) {
  const { l, k } = levels(powers), n = l.length, spoken = [];
  for (let i = 0; i < n; i++) if (l[i] - k[i] > ON && l[i] > QUIET) spoken.push(l[i]);
  if (!spoken.length) return [];
  const floor = Math.max(QUIET, share(spoken, 0.95) - UNDER);
  const bits = [];
  let s = -1;
  const going = (i) => l[i] - k[i] > OFF && l[i] > floor - 4;
  for (let i = 0; i <= n; i++) {
    if (s < 0) {
      if (i < n && l[i] - k[i] > ON && l[i] > floor) { s = i; while (s > 0 && going(s - 1)) s--; }
    } else if (i === n || !going(i)) {
      if (bits.length && s <= bits.at(-1)[1]) bits.at(-1)[1] = i; else bits.push([s, i]);
      s = -1;
    }
  }
  const lines = [];
  for (const [a, b] of bits) {
    const line = lines.at(-1);
    if (line && (a - line.at(-1)[1]) * FRAME < JOIN) line.push([a, b]); else lines.push([[a, b]]);
  }
  const split = (line) => {
    if ((line.at(-1)[1] - line[0][0]) * FRAME <= LONG) return [line];
    let best = 0, gap = BREATH / FRAME;
    for (let i = 1; i < line.length; i++) if (line[i][0] - line[i - 1][1] >= gap) { gap = line[i][0] - line[i - 1][1]; best = i; }
    return best ? [...split(line.slice(0, best)), ...split(line.slice(best))] : [line];
  };
  return lines.flatMap(split).map((line) => ({ start: line[0][0] * FRAME, end: line.at(-1)[1] * FRAME }))
    .filter((x) => x.end - x.start >= SHORT);
}

// ---------------------------------------------------------------- the job's own sums

export const PART = 60; // s compared at a time
export const EDGE = 2; // s heard either side of a part, so levels are right at its ends
// from: where to begin. It starts a little before, so a line under way there is found whole.
export const partsOf = (duration, from = 0) => {
  const out = [];
  for (let t = Math.max(0, from - LONG); t < duration - 0.05; t += PART) out.push({ start: t, end: Math.min(duration, t + PART), from: Math.max(0, t - EDGE), to: Math.min(duration, t + PART + EDGE) });
  return out;
};
// The frames of a part that are its own, from what was compared.
export const ownFrames = (part, powers) => {
  const a = Math.round((part.start - part.from) / FRAME), b = a + Math.round((part.end - part.start) / FRAME);
  return { left: powers.left.slice(a, b), kept: powers.kept.slice(a, b) };
};

// Where to try the match first: five half minutes through the programme, or all of a short one.
export function triesOf(duration) {
  if (duration <= 180) return [{ from: 0, to: duration }];
  return [0.1, 0.3, 0.5, 0.7, 0.9].map((at) => { const from = duration * at - 17; return { from, to: from + 34 }; });
}

export const ENOUGH = 0.3; // the least share of the programme that must match
// What the tries say: { ok, lag } or { ok: false, why }. 'loose' has a lag too: the tracks run
// together but were mixed differently, so it can be tried, with some wrong blocks. tries: [{ lag, sure, match, back }],
// where back is the match with the tracks the other way round.
export function verdict(tries) {
  const heard = tries.filter((t) => t.match.heard > 3);
  if (!heard.length) return { ok: false, why: 'silent' };
  const sure = heard.filter((t) => t.sure >= 8);
  if (sure.length * 2 < heard.length || !sure.length) return { ok: false, why: 'different' };
  const lag = sure.map((t) => t.lag).sort((a, b) => a - b)[sure.length >> 1];
  const same = sure.filter((t) => Math.abs(t.lag - lag) <= RATE * 0.005);
  if (same.length * 2 <= heard.length) return { ok: false, why: 'different' };
  const total = (f) => heard.reduce((n, t) => n + f(t), 0);
  const clean = total((t) => t.match.clean * t.match.heard) / total((t) => t.match.heard);
  if (total((t) => t.back.energy) > 3 * total((t) => t.match.energy) && clean < 0.98) return { ok: false, why: 'swapped', clean };
  if (clean < ENOUGH) return { ok: false, why: 'loose', lag, clean };
  return { ok: true, lag, clean };
}

// The lines found in parts that began at `start`, in the programme's time, without those over
// by `from`.
export const linesFrom = (lines, start, from = 0) => lines.map((l) => ({ start: l.start + start, end: l.end + start })).filter((l) => l.end > from + 0.1);

// The blocks to add for these lines: a little room at each end, without touching each other
// or the blocks already there.
export function blocksFor(lines, blocks = [], duration = Infinity) {
  const out = [], taken = [...blocks].sort((a, b) => a.start - b.start);
  lines.forEach((l, i) => {
    let start = Math.max(0, l.start - 0.05, i ? (lines[i - 1].end + l.start) / 2 : 0);
    let end = Math.min(duration, l.end + 0.1, i + 1 < lines.length ? (l.end + lines[i + 1].start) / 2 : Infinity);
    const whole = end - start;
    for (const b of taken) {
      if (b.end <= start || b.start >= end) continue;
      if (b.start - start > end - b.end) end = b.start; else start = b.end;
    }
    if (end - start >= SHORT && end - start > whole / 2) out.push({ start, end });
  });
  return out;
}
