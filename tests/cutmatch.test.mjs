import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPrints, matchCuts, planCut, timeInCut, blocksInCut, stretchesInCut, PRINT_RATE } from '../app/js/cutmatch.js';

// Sound that's never the same twice: a few tones that change every 0.1 s.
function sound(secs, seed) {
  let s = seed;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const out = new Float32Array(secs * PRINT_RATE);
  for (let i = 0; i < out.length; i += 800) {
    const tones = Array.from({ length: 6 }, () => [200 + rnd() * 2800, rnd() * 0.1, rnd() * 6]);
    for (let k = i; k < Math.min(out.length, i + 800); k++) for (const [f, v, p] of tones) out[k] += v * Math.sin(2 * Math.PI * f * k / PRINT_RATE + p);
  }
  return out;
}
const join = (...parts) => { const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
const prints = (x, step = 5000) => { const p = createPrints(); for (let i = 0; i < x.length; i += step) p.add(x.subarray(i, i + step)); return p.done(); };
const part = (x, a, z) => x.subarray(a * PRINT_RATE, z * PRINT_RATE);
const near = (a, b, by = 0.15) => assert.ok(Math.abs(a - b) < by, `${a} isn’t ${b}`);

const old = sound(120, 1), extra = sound(10, 99);

test('each stretch of the old version is found in the new, to a few milliseconds', () => {
  // A 3 s slate, 30–45 cut, 10 s added at 80, all quieter and noisier.
  const next = join(new Float32Array(3 * PRINT_RATE), part(old, 0, 30), part(old, 45, 80), extra, part(old, 80, 120)).map((v, i) => v * 0.4 + 0.004 * Math.sin(i * i));
  const runs = matchCuts(prints(old), prints(next));
  assert.deepEqual(runs.map((r) => Math.round(r.by * 100) / 100), [3, -12, -2]);
  for (const [i, a, z] of [[0, 0, 30], [1, 45, 80], [2, 80, 120]]) { near(runs[i].a, a, 0.3); near(runs[i].z, z, 0.3); }
  for (const [i, by] of [3, -12, -2].entries()) near(runs[i].by, by, 0.004);
  const plan = planCut(runs, 120, 118, 1 / 25);
  assert.equal(plan.gone.length, 1);
  near(plan.gone[0].a, 30); near(plan.gone[0].z, 45); near(plan.gone[0].at, 33);
  assert.equal(plan.added.length, 2);
  near(plan.added[0].z, 3); near(plan.added[1].a, 68); near(plan.added[1].z, 78);
});
test('prints come out the same however the sound is fed in', () => {
  assert.deepEqual(prints(part(old, 0, 5), 333), prints(part(old, 0, 5), 40000));
});
test('another programme isn’t matched, nor silence', () => {
  assert.deepEqual(matchCuts(prints(old), prints(sound(120, 7))), []);
  assert.deepEqual(matchCuts(prints(new Float32Array(80000)), prints(new Float32Array(80000))), []);
  assert.deepEqual(matchCuts(new Uint32Array(0), prints(old)), []);
});
test('the same cut has nothing to move', () => {
  const plan = planCut(matchCuts(prints(old), prints(old)), 120, 120, 0.04);
  assert.deepEqual([plan.gone, plan.added, plan.swapped, plan.sound], [[], [], [], []]);
  assert.deepEqual(blocksInCut(plan, [{ start: 5, end: 8 }]), [{ start: 5, end: 8, why: null }]);
});
test('two scenes that changed places are both found', () => {
  const next = join(part(old, 0, 20), part(old, 70, 100), part(old, 20, 70), part(old, 100, 120));
  const plan = planCut(matchCuts(prints(old), prints(next)), 120, 120);
  assert.deepEqual([plan.gone, plan.added, plan.swapped], [[], [], []]);
  near(timeInCut(plan, 30), 60, 0.01); near(timeInCut(plan, 80), 30, 0.01); near(timeInCut(plan, 110), 110, 0.01);
});

// 60–85 cut, 5 s added at 150, and 200–210 swapped for 4 s of something else.
const plan = planCut([{ a: 0, z: 59.9, by: 0 }, { a: 85.1, z: 150.05, by: -25.0004 }, { a: 149.95, z: 200, by: -20 }, { a: 210, z: 299.9, by: -26 }], 300, 274, 1 / 25);
test('a cut takes out exactly as much as the rest moved, in whole frames', () => {
  assert.equal(plan.gone.length, 1);
  assert.ok(Math.abs(plan.gone[0].z - plan.gone[0].a - 25) < 1e-9);
  assert.equal(plan.parts[1].by, -25);
  assert.deepEqual(plan.swapped, [{ a: 200, z: 210, to: { a: 180, z: 184 } }]);
});
test('blocks move with their scenes, and say what to check', () => {
  const b = (start, end) => ({ start, end }), r = (x) => ({ start: Math.round(x.start * 100) / 100, end: Math.round(x.end * 100) / 100, why: x.why });
  assert.deepEqual(blocksInCut(plan, [b(10, 12), b(58, 62), b(70, 73), b(90, 92), b(149, 152), b(202, 205), b(250, 252), b(299, 302)]).map(r), [
    { start: 10, end: 12, why: null },
    { start: 58, end: 62, why: 'cut' }, // two seconds of it are left
    { start: 60, end: 60, why: 'gone' },
    { start: 65, end: 67, why: null },
    { start: 130, end: 133, why: 'cut' }, // most of it is after the added scene
    { start: 180.8, end: 183.8, why: 'swapped' },
    { start: 224, end: 226, why: null },
    { start: 273, end: 276, why: null }, // past the end of the sound
  ]);
});
test('a block kept past a cut stops at the next one', () => {
  const out = blocksInCut(plan, [{ start: 57, end: 63 }, { start: 86, end: 88 }]);
  assert.equal(out[0].end, 61);
  assert.equal(out[1].start, 61);
});
test('a block is never left shorter than it was, unless something’s in the way', () => {
  for (let t = 0; t < 298; t += 0.37) {
    const [x] = blocksInCut(plan, [{ start: t, end: t + 2 }]);
    if (x.why === 'gone') continue;
    assert.ok(x.start >= 0 && x.end > x.start);
    if (!x.why || x.why === 'cut') assert.ok(Math.abs(x.end - x.start - 2) < 1e-9);
  }
});
test('sound that changed in place is kept, and the blocks under it are to check', () => {
  const p = planCut([{ a: 0, z: 50, by: 1 }, { a: 60, z: 100, by: 1.001 }], 100, 101);
  assert.equal(p.parts.length, 1);
  assert.deepEqual(p.sound, [{ a: 50, z: 60 }]);
  assert.deepEqual(blocksInCut(p, [{ start: 52, end: 55 }, { start: 61, end: 63 }]).map((x) => x.why), ['sound', null]);
});
test('no-go zones and scenes are split, joined or dropped with the cut', () => {
  const [over, inside, across] = stretchesInCut(plan, [{ start: 55, end: 90 }, { start: 65, end: 80 }, { start: 140, end: 160 }]);
  assert.equal(over.length, 1);
  near(over[0].start, 55, 0.01); near(over[0].end, 65, 0.01);
  assert.deepEqual(inside, []);
  assert.equal(across.length, 2); // around the added scene
  near(across[0].end, 125, 0.01); near(across[1].start, 130, 0.01);
});
test('a time that was cut is where the cut is', () => {
  near(timeInCut(plan, 70), 60, 0.01);
  assert.equal(timeInCut(plan, 205), 182);
});
