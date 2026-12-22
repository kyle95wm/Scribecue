// The parts of a browser-made reviewer's video that need no browser (reviewplan.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { outSize, reviewBitrate, firstFrame, pausedTime, frameTC, scriptLook, wrapLines, scriptAt } from '../app/js/reviewplan.js';
import { fmtTC } from '../app/js/formats.js';
import { ffExact } from '../app/js/ffcmd.js';

test('the picture is never bigger than it was, with even sides', () => {
  assert.deepEqual(outSize(1920, 1080, 720), { width: 1280, height: 720 });
  assert.deepEqual(outSize(1920, 1080, 480), { width: 854, height: 480 });
  assert.deepEqual(outSize(640, 360, 720), { width: 640, height: 360 });
  assert.deepEqual(outSize(853, 481, 0), { width: 852, height: 480 });
  assert.ok(reviewBitrate(1280, 720, 24) > reviewBitrate(854, 480, 24));
});

test('the timecode is the frame’s own, with no drift over two hours', () => {
  for (const shown of [23.976, 24, 25, 29.97, 30, 50, 59.94]) {
    const fps = ffExact(shown), seen = new Set();
    for (const n of [0, 1, 1799, 1800, 17982, Math.round(7200 * fps)]) { seen.add(frameTC(n, fps)); assert.equal(frameTC(n, fps), fmtTC((n + 0.5) / fps, fps)); }
    assert.equal(seen.size, 6);
  }
  assert.equal(frameTC(1800, ffExact(29.97)), '00:01:00;02', 'drop-frame');
});

test('each picture goes to the nearest frame, so a variable rate keeps time', () => {
  for (const fps of [24000 / 1001, 25, 60000 / 1001]) for (let n = 0; n < 5000; n += 7) assert.equal(firstFrame(n / fps, fps), n);
  assert.equal(firstFrame(1.01, 25), 25); assert.equal(firstFrame(1.03, 25), 26);
  assert.equal(firstFrame(-0.2, 25), 0);
});

test('a pause holds the picture before it', () => {
  const at = pausedTime([{ at: 40, secs: 3 }, { at: 20, secs: 2 }]);
  assert.deepEqual([0, 19.96, 20, 39.96, 40, 50].map((t) => +at(t).toFixed(2)), [0, 19.96, 22, 41.96, 45, 55]);
  assert.equal(at(1), 1, 'going back starts again');
});

test('the script shows for its block’s time, wrapped to fit', () => {
  const at = scriptAt([{ start: 5, end: 8, text: 'b' }, { start: 1, end: 3, text: 'a' }, { start: 6, end: 7, text: ' ' }, { start: 7, end: 9, text: 'c' }]);
  const seen = [0, 1, 2.9, 3, 5, 7.5, 8, 9].map((t) => at(t).map((b) => b.text).join('+'));
  assert.deepEqual(seen, ['', 'a', 'a', '', 'b', 'b+c', 'c', '']);
  assert.deepEqual(wrapLines('one <i>two</i> three\nfour', 8, (s) => s.length), ['one two', 'three', 'four']);
  assert.deepEqual(wrapLines('averyveryverylongword', 5, (s) => s.length), ['averyveryverylongword']);
  assert.equal(scriptLook({ size: 'm', bg: 'dark', pos: 'top' }, 576).line, 40);
});
