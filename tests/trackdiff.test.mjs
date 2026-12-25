// Finding the narrator by comparing a described mix with the original. The programme here is
// noise that swells and fades, and the narrator is a buzz at speech's pitches.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RATE, FRAME, fft, lagOf, compare, matchOf, linesOf, partsOf, ownFrames, linesFrom, triesOf, verdict, blocksFor } from '../app/js/trackdiff.js';

let seed = 1;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
const programme = (secs) => { let y = 0; return Float32Array.from({ length: secs * RATE }, (_, i) => { y = 0.6 * y + rnd() * 0.2; return y * (0.6 + 0.4 * Math.sin(i / RATE * 1.7)); }); };
const SAID = [[3, 5], [8, 9.5], [14, 17], [22, 24]];
// The original turned down under the narrator, quieter overall, and late by `lag` samples.
function described(original, said = SAID, { lag = 0, duck = 0.35, gain = 0.8 } = {}) {
  const out = new Float32Array(original.length);
  let g = 1;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE, on = said.some(([a, b]) => t > a - 0.2 && t < b + 0.3), speaks = said.some(([a, b]) => t >= a && t < b);
    g += ((on ? duck : 1) - g) * 0.0005;
    let v = original[i] * g * gain;
    if (speaks) for (let h = 1; h < 16; h++) v += 0.03 * Math.sin(2 * Math.PI * (170 + 15 * Math.sin(t * 9)) * h * t + h);
    if (i + lag < out.length) out[i + lag] = v;
  }
  return out;
}
const O = programme(28), M = described(O);
const tried = (m, o) => { const { lag, sure } = lagOf(m, o); return { lag, sure, match: matchOf(compare(m, o, lag)), back: matchOf(compare(o, m, -lag)) }; };

test('the FFT finds a tone', () => {
  const re = Float64Array.from({ length: 64 }, (_, i) => Math.cos(2 * Math.PI * 5 * i / 64)), im = new Float64Array(64);
  fft(re, im);
  assert.ok(Math.abs(re[5] - 32) < 1e-9 && Math.abs(re[59] - 32) < 1e-9 && Math.abs(re[6]) < 1e-9);
});

test('tracks that aren’t in step are lined up', () => {
  assert.equal(lagOf(M, O).lag, 0);
  assert.equal(lagOf(described(O, SAID, { lag: 960 }), O).lag, 960);
  assert.equal(lagOf(O, described(O, SAID, { lag: 320 })).lag, -320);
  assert.ok(lagOf(programme(28), O).sure < 8, 'no match is no guess');
  assert.equal(lagOf(new Float32Array(10), new Float32Array(10)).sure, 0);
});

test('the narrator’s lines are found, with the programme turned down under them', () => {
  for (const lag of [0, 960]) {
    const m = lag ? described(O, SAID, { lag }) : M, lines = linesOf(compare(m, O, lag));
    assert.equal(lines.length, SAID.length, JSON.stringify(lines));
    lines.forEach((l, i) => {
      assert.ok(Math.abs(l.start - SAID[i][0] - lag / RATE) < 0.2, `start ${l.start}`);
      assert.ok(Math.abs(l.end - SAID[i][1] - lag / RATE) < 0.2, `end ${l.end}`);
    });
  }
  assert.deepEqual(linesOf(compare(O, O)), [], 'the same track twice has none');
});

test('comparing a part at a time finds the same lines as all at once', () => {
  const left = [], kept = [], dur = 28;
  for (const start of [0, 10, 20]) {
    const p = { start, end: Math.min(dur, start + 10), from: Math.max(0, start - 2), to: Math.min(dur, start + 12) }, cut = (x) => x.slice(p.from * RATE, p.to * RATE);
    const own = ownFrames(p, compare(cut(M), cut(O)));
    assert.equal(own.left.length, Math.round((p.end - p.start) / FRAME));
    left.push(...own.left); kept.push(...own.kept);
  }
  const lines = linesOf({ left: Float32Array.from(left), kept: Float32Array.from(kept) });
  assert.equal(lines.length, SAID.length);
  lines.forEach((l, i) => assert.ok(Math.abs(l.start - SAID[i][0]) < 0.2));
});

test('a long line is split at its longest pause, and close bits are joined', () => {
  const said = [[2, 8], [8.4, 14], [20, 21], [21.3, 23]];
  const lines = linesOf(compare(described(O, said), O));
  assert.deepEqual(lines.map((l) => Math.round(l.start)), [2, 8, 20]);
  assert.ok(Math.abs(lines[2].end - 23) < 0.2);
});

test('tracks that match are taken, and others say why not', () => {
  assert.equal(verdict([tried(M, O)]).ok, true);
  assert.equal(verdict([tried(O, O)]).ok, true, 'no narrator, but they match');
  assert.equal(verdict([tried(programme(28), O)]).why, 'different');
  assert.equal(verdict([tried(new Float32Array(O.length), new Float32Array(O.length))]).why, 'silent');
  const t = (lag, clean, energy = 1, back = 1) => ({ lag, sure: 50, match: { heard: 30, clean, energy }, back: { energy: back } });
  assert.deepEqual(verdict([t(0, 0.8), t(10, 0.8), t(0, 0.6)]).ok, true);
  assert.equal(verdict([t(0, 0.8), t(3000, 0.8), t(6000, 0.8), t(6000, 0.8)]).why, 'different', 'a different cut');
  assert.equal(verdict([t(0, 0.1), t(0, 0.2)]).why, 'loose');
  assert.equal(verdict([t(0, 0.7, 1, 10)]).why, 'swapped');
});

test('the parts and the tries cover the programme', () => {
  assert.deepEqual(partsOf(130).map((p) => [p.start, p.end, p.from, p.to]), [[0, 60, 0, 62], [60, 120, 58, 122], [120, 130, 118, 130]]);
  const p = partsOf(200, 100);
  assert.deepEqual([p[0].start, p[0].from, p.at(-1).end], [90, 88, 200], 'a little before the playhead');
  assert.equal(partsOf(200, 4)[0].start, 0);
  assert.deepEqual(triesOf(100), [{ from: 0, to: 100 }]);
  const tries = triesOf(7200);
  assert.equal(tries.length, 5);
  assert.ok(tries.every((t) => t.from > 0 && t.to < 7200 && t.to - t.from === 34));
});

test('from the playhead, a line under way there is kept whole, and earlier ones are left out', () => {
  const lines = [{ start: 1, end: 3 }, { start: 8, end: 12 }, { start: 15, end: 16 }];
  assert.deepEqual(linesFrom(lines, 90, 100), [{ start: 98, end: 102 }, { start: 105, end: 106 }]);
  assert.deepEqual(linesFrom(lines, 90, 102)[0], { start: 105, end: 106 }, 'one that ends there is over');
  assert.equal(linesFrom(lines, 0).length, 3);
});

test('blocks get a little room, and leave the ones already there alone', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`);
  const [a, b] = blocksFor([{ start: 1, end: 2 }, { start: 2.1, end: 4 }]);
  near(a.start, 0.95); near(a.end, 2.05); near(b.start, 2.05); near(b.end, 4.1);
  assert.deepEqual(blocksFor([{ start: 1, end: 2 }], [{ start: 0.5, end: 2.5 }]), []);
  const [c] = blocksFor([{ start: 1, end: 3 }], [{ start: 0, end: 1.2 }]);
  near(c.start, 1.2);
  assert.deepEqual(blocksFor([{ start: 1, end: 3 }], [{ start: 0, end: 2.6 }]), [], 'mostly there already');
  near(blocksFor([{ start: 8, end: 9.99 }], [], 10)[0].end, 10);
});
