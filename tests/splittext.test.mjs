import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitAtShare, splitAtCursor, shareOf, lastWord } from '../app/js/splittext.js';

const LINE = 'Mara opens the door. She crosses the dark hallway and picks up a letter from the floor.';

test('the words split where the playhead is, not always in the middle', () => {
  assert.deepEqual(splitAtShare(LINE, 0.5), ['Mara opens the door. She crosses the dark', 'hallway and picks up a letter from the floor.']);
  assert.deepEqual(splitAtShare(LINE, 0.8), ['Mara opens the door. She crosses the dark hallway and picks up a letter', 'from the floor.']);
});

test('a sentence ending close by is where it splits', () => {
  for (const share of [0.12, 0.2, 0.3, 0.36]) {
    assert.deepEqual(splitAtShare(LINE, share), ['Mara opens the door.', 'She crosses the dark hallway and picks up a letter from the floor.'], String(share));
  }
});

test('so is the end of a line, whichever half it is in', () => {
  const text = 'Mara opens the door\nShe crosses the hallway\nA letter';
  assert.deepEqual(splitAtShare(text, 0.35), ['Mara opens the door', 'She crosses the hallway\nA letter']);
  assert.deepEqual(splitAtShare(text, 0.85), ['Mara opens the door\nShe crosses the hallway', 'A letter']);
});

test('a title or an initial is not the end of a sentence', () => {
  assert.deepEqual(splitAtShare('Then old Mr. Smith walks in', 0.6), ['Then old Mr. Smith', 'walks in']);
  assert.equal(splitAtShare('Outside, J. Smith waits by a car', 0.5)[0], 'Outside, J. Smith');
  assert.equal(splitAtShare('She waits… then runs down the hill', 0.6)[0], 'She waits… then runs');
});

test('each half gets a word, however near the end the playhead is', () => {
  assert.deepEqual(splitAtShare('He runs away', 0.01), ['He', 'runs away']);
  assert.deepEqual(splitAtShare('He runs away', 0.99), ['He runs', 'away']);
});

test('text with nowhere to split stays in the first half', () => {
  assert.deepEqual(splitAtShare('Running', 0.5), ['Running', '']);
  assert.deepEqual(splitAtShare('', 0.5), ['', '']);
  assert.deepEqual(splitAtShare('[music and rain]', 0.5), ['[music and rain]', '']);
});

test('notes that are not read take no time, and stay whole', () => {
  const said = (s) => s.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim().length;
  const text = '[whispering, very slowly and quietly] He runs. She waits here.';
  assert.deepEqual(splitAtShare(text, 0.35, said), ['[whispering, very slowly and quietly] He runs.', 'She waits here.']);
  assert.deepEqual(splitAtShare('[one] [two]', 0.5, said), ['[one]', '[two]']);
});

test('italics across the split carry on in the second half', () => {
  assert.deepEqual(splitAtCursor('A sign: <i>Closed for winter</i>', 19), ['A sign: <i>Closed</i>', '<i>for winter</i>']);
  assert.deepEqual(splitAtCursor('<b><i>One two</i></b>', 10), ['<b><i>One</i></b>', '<b><i>two</i></b>']);
  assert.deepEqual(splitAtCursor('<i>One</i> two', 11), ['<i>One</i>', 'two']);
  assert.deepEqual(splitAtCursor('<i>One two', 7), ['<i>One', 'two']);
});

test('the text cursor splits exactly there, on either side of the space', () => {
  const at = LINE.indexOf(' hallway');
  for (const pos of [at, at + 1]) {
    assert.deepEqual(splitAtCursor(LINE, pos), ['Mara opens the door. She crosses the dark', 'hallway and picks up a letter from the floor.']);
  }
});

test('inside a word, it splits at the nearer end of it', () => {
  assert.equal(splitAtCursor(LINE, LINE.indexOf('hallway') + 1)[0].endsWith('dark'), true);
  assert.equal(splitAtCursor(LINE, LINE.indexOf('hallway') + 6)[0].endsWith('hallway'), true);
});

test('at the start or end of the text there is nothing to split', () => {
  assert.equal(splitAtCursor(LINE, 0), null);
  assert.equal(splitAtCursor(LINE, LINE.length), null);
  assert.equal(splitAtCursor('One two ', 8), null);
  assert.equal(splitAtCursor('', 0), null);
  assert.equal(splitAtCursor('Running', 3), null);
});

test('how far through the words a split is', () => {
  assert.equal(shareOf(['four', 'four']), 0.5);
  assert.equal(shareOf(['one', 'seven more']) < 0.3, true);
  assert.equal(shareOf(['', '']), 0.5);
});

test('the message names the last word before the split, without its tags', () => {
  assert.equal(lastWord('Mara opens the door.'), 'door.');
  assert.equal(lastWord('A sign: <i>Closed</i>'), 'Closed');
});
