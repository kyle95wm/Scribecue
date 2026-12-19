import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareWords } from '../app/js/takewords.js';

const missing = (script, heard) => { const r = compareWords(script, heard); return r.kind === 'missing' ? r.missing : r.kind; };

test('a take that was read as written is fine, however Whisper writes it', () => {
  const same = [
    ['She walks to the door.', 'She walks to the door.'],
    ['She’s in the living room. It’s grey.', 'she\'s in the livingroom, its gray'],
    ['Rain. [pause] A man runs past.', 'Rain, a man runs past.'],
    ['<i>In 1984</i>, 42 men wait.', 'In nineteen eighty-four, forty-two men wait.'],
    ['Three men wait at 10 Downing Street.', '3 men wait at ten Downing Street.'],
    ['The colour drains from the neighbour’s face.', 'The color drains from the neighbor\'s face.'],
    ['', 'Anything'], ['[A long shot.]', ''],
    ['Okay.', 'Okay.'],
    ['Written & Directed by Sam Lee.', 'Written and directed by Sam Lee.'],
    ['She picks up the fallen tub of ice cream.', 'She picks up a full on top of ice cream.'],
  ];
  for (const [a, b] of same) assert.equal(missing(a, b), 'ok', `${a} / ${b}`);
});

test('misheard names and single slips aren’t reported', () => {
  assert.equal(missing('Siobhan hugs Caoimhe by the Aston Martin.', 'Shivon hugs Keeva by the Aston Martin.'), 'ok');
  assert.equal(missing('She quickly walks to the old door.', 'She walks to the door.'), 'ok');
  assert.equal(missing('He sits on the bed.', 'He sits in the bed.'), 'ok');
});

test('a sentence that wasn’t read is, wherever it is', () => {
  const s = 'Emma opens the letter. She turns away. Outside, rain falls.';
  assert.deepEqual(missing(s, 'She turns away. Outside, rain falls.'), ['Emma opens the letter.']);
  assert.deepEqual(missing(s, 'Emma opens the letter. Outside rain falls.'), ['She turns away.']);
  assert.deepEqual(missing(s, 'Emma opens the letter. She turns away.'), ['Outside, rain falls.']);
  assert.deepEqual(missing(s, 'She turns away.'), ['Emma opens the letter.', 'Outside, rain falls.']);
  assert.deepEqual(missing('Night. A car pulls up.', 'A car pulls up.'), ['Night.']);
});

test('sentences that start alike are told apart', () => {
  assert.deepEqual(missing('The man sits. The dog runs off.', 'The dog runs off.'), ['The man sits.']);
  assert.deepEqual(missing('He sees the car. The driver gets in the van. He waves.', 'He sees the car. He waves.'), ['The driver gets in the van.']);
});

test('several words left out of a sentence are reported; fewer aren’t', () => {
  assert.deepEqual(missing('She picks up the red leather suitcase from under the bed and leaves.', 'She picks up the red leather suitcase and leaves.'), ['from under the bed']);
  assert.deepEqual(missing('AI-assisted audio description by Sam Lee.', 'Audio description by Sam Leigh.'), ['AI-assisted']);
  assert.equal(missing('She picks up the red suitcase and leaves.', 'She picks up the suitcase and leaves.'), 'ok');
});

test('silence, and another line', () => {
  assert.equal(missing('She walks to the door.', ''), 'silent');
  assert.equal(missing('She walks to the door.', 'Thank you.'), 'silent');
  assert.equal(missing('She walks to the door.', 'Meanwhile, two police cars race across town.'), 'other');
});

test('extra words, such as a false start, aren’t missing ones', () => {
  assert.equal(missing('She walks to the door.', 'She walks, she walks to the door.'), 'ok');
});
