import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { tooSmall, sizeWatcher, MIN_W, MIN_H } from '../app/js/winsize.js';

test('a window is too small below 720 × 500', () => {
  assert.equal(tooSmall(720, 500), false);
  assert.equal(tooSmall(719, 900), true);
  assert.equal(tooSmall(1440, 499), true);
  assert.equal(tooSmall(1920, 1080), false);
});

test('the message comes once each time the window becomes too small', () => {
  const say = sizeWatcher();
  assert.equal(say(1280, 800), false);
  assert.equal(say(700, 800), true);
  assert.equal(say(680, 800), false); // still too small: not again
  assert.equal(say(700, 480), false);
  assert.equal(say(900, 600), false); // big enough again
  assert.equal(say(900, 450), true); // and too small again
});

test('a window too small from the start gets the message', () => {
  assert.equal(sizeWatcher()(640, 480), true);
});

test('the fit check tests the smallest size', async () => {
  const check = await readFile(new URL('../scripts/fit-check.mjs', import.meta.url), 'utf8');
  assert.match(check, new RegExp(`open\\(${MIN_W}, `));
  assert.match(check, new RegExp(`open\\(\\d+, ${MIN_H}\\)`));
});
