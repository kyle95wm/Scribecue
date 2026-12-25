import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wordsOf, align, namesRight, marked, spread, cleanNames, clipOf, timingGaps, score, summary, details } from '../scripts/compare-stt.mjs';

test('capitals, punctuation, spelling and small numbers aren’t mistakes', () => {
  assert.deepEqual(wordsOf('<i>The gray</i> car’s 2 doors.'), wordsOf("the grey car's two doors"));
  assert.notDeepEqual(wordsOf('Mara'), wordsOf('Marla'));
});

test('wrong, missing and added words are each one mistake', () => {
  const e = (a, b) => align(wordsOf(a), wordsOf(b)).errors;
  assert.equal(e('Mara opens the door', 'Mara opens the door'), 0);
  assert.equal(e('Mara opens the door', 'Marla opens the door'), 1);
  assert.equal(e('Mara opens the door', 'opens the door now'), 2);
  assert.equal(e('', 'you'), 1);
  assert.equal(e('Mara waits', ''), 2);
  assert.equal(marked(wordsOf('Mara opens the door'), wordsOf('Marla opens door now')), '**marla** opens ~~the~~ door **now**');
});

test('names count each time they’re said, and longer ones must be whole', () => {
  const n = (a, b, names) => namesRight(wordsOf(a), wordsOf(b), names);
  assert.deepEqual(n('Siobhán hugs Theo. Theo smiles.', 'Shivon hugs Theo. Theo smiles.', ['Siobhán', 'Theo']), { said: 3, right: 2 });
  assert.deepEqual(n('Mara Quill waits', 'Mara Quail waits', ['Mara Quill']), { said: 1, right: 0 });
  assert.deepEqual(cleanNames([' Mara ', 'Mara', '', '<b>Theo</b>\nLee']), ['Mara', 'Theo Lee']);
});

test('blocks are spread through the script, and cut as the app cuts them', () => {
  assert.deepEqual(spread([0, 1, 2, 3, 4, 5, 6, 7, 8], 3), [0, 4, 8]);
  assert.deepEqual(spread([1, 2], 5), [1, 2]);
  assert.deepEqual(spread([1, 2], 1), [1]);
  const b = [{ start: 0.1, end: 1 }, { start: 1.1, end: 2 }, { start: 5, end: 6 }];
  assert.deepEqual(clipOf(b, 0), { from: 0, to: 1.1 });
  assert.deepEqual(clipOf(b, 1), { from: 1, to: 2.2 });
});

test('timings are compared over the words both heard', () => {
  const w = (text, start, end) => ({ text, start, end });
  const g = timingGaps([w('Mara', 1, 1.4), w('waits.', 1.5, 2)], [{ word: 'Marla', start: 1, end: 1.3 }, { word: 'waits', start: 1.75, end: 2.25 }]);
  assert.deepEqual(g, { words: 1, of: 2, starts: [0.25], ends: [0.25] });
});

test('a clip that failed is left out of the score, and said', () => {
  const clips = [{ n: 1, start: 61, text: 'Mara waits.' }, { n: 2, start: 70, text: 'Theo runs.' }];
  const results = [{ label: 'a', heard: [{ text: 'Marla waits.', secs: 1, cost: 0 }, { failed: 'busy' }] }, { label: 'b', heard: [{ text: 'Mara waits', secs: 2, cost: 0.001 }, { text: 'Theo runs', secs: 2, cost: 0.001 }] }];
  const s = score(clips, results[0].heard, ['Mara']);
  assert.deepEqual([s.errors, s.words, s.clips, s.failed, s.right, s.said], [1, 2, 1, 1, 0, 1]);
  assert.match(summary(results, clips, ['Mara']), /\| a \(1 failed\) \| 50\.0% \(1 of 2\).*\n\| b \| 0\.0% \(0 of 4\) \| 2 of 2 \| 1 of 1 \| 2\.0 s \| \$0\.0020 \|/);
  assert.match(details(results, clips), /Block 1, 1:01\.0[\s\S]*- a: \*\*marla\*\* waits\n- All right: b[\s\S]*- a: failed \(busy\)/);
});
