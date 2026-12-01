import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { usualHeight, heightOf, heightFor, stepHeight, readHeight, leastHeight, mostHeight, chromeHeight, SHORT, SNAP, STEP } from '../app/js/tlsize.js';

test('a tall window keeps the usual heights: 210 px, 290 px in Record', () => {
  assert.equal(usualHeight(1000), 210);
  assert.equal(usualHeight(1000, true), 290);
  assert.equal(heightOf(null, 1000), 210);
});

test('a short window shrinks the timeline, so the video and the list keep room', () => {
  assert.equal(usualHeight(500), 150);
  assert.equal(usualHeight(500, true), 200);
  assert.equal(usualHeight(300), leastHeight());
  assert.ok(usualHeight(620) < 210);
});

test('a dragged height holds, within what the window allows', () => {
  assert.equal(heightOf(400, 1000), 400);
  assert.equal(heightOf(400, 500), mostHeight(500));
  assert.equal(heightOf(20, 1000), leastHeight());
  assert.equal(heightOf(20, 1000, true), leastHeight(true));
});

test('dragging near the usual height snaps back to it', () => {
  assert.equal(heightFor(210 + SNAP, 1000), null);
  assert.equal(heightFor(210 - SNAP, 1000), null);
  assert.equal(heightFor(210 + SNAP + 1, 1000), 210 + SNAP + 1);
  assert.equal(heightFor(5000, 1000), mostHeight(1000));
});

test('the arrow keys move a step, and stop at the usual height on the way', () => {
  assert.equal(stepHeight(null, 1, 1000), 210 + STEP);
  assert.equal(stepHeight(null, -1, 1000), 210 - STEP);
  assert.equal(stepHeight(215 + STEP, -1, 1000), null);
  assert.equal(stepHeight(leastHeight(), -1, 1000), leastHeight());
});

test('a stored height that makes no sense reads as the usual height', () => {
  for (const raw of [null, undefined, '', 'tall', '-5', '0', 'Infinity']) assert.equal(readHeight(raw), null);
  assert.equal(readHeight('180'), 180);
});

test('a short window has a slimmer header and footer, so the timeline may be taller', () => {
  assert.equal(chromeHeight(SHORT), 58);
  assert.equal(chromeHeight(SHORT + 1), 72);
  assert.equal(mostHeight(500), 500 - 58 - 200);
  assert.equal(mostHeight(900), 900 - 72 - 200);
});

test('the short-window height matches the stylesheet', async () => {
  const css = await readFile(new URL('../app/css/style.css', import.meta.url), 'utf8');
  const short = /@media \(max-height: (\d+)px\) \{ :root \{ --headh: (\d+)px; --footh: (\d+)px; \} \}/.exec(css);
  assert.ok(short, 'the short-window rule is in style.css');
  assert.equal(Number(short[1]), SHORT);
  assert.equal(Number(short[2]) + Number(short[3]), chromeHeight(SHORT));
  const usual = /--headh: (\d+)px;[^\n]*\n\s*--footh: (\d+)px;/.exec(css);
  assert.equal(Number(usual[1]) + Number(usual[2]), chromeHeight(SHORT + 1));
});
