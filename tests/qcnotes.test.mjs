import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanChoices, notesPlan, reviewVideoFrom } from '../app/js/qcnotes.js';

const here = { has: true, ffmpeg: true, voices: true, tts: true, source: 1080 };

test('a first time makes a QC package, and a video with the readings and timecode', () => {
  const o = cleanChoices(null);
  assert.equal(o.kind, 'scribecue');
  assert.equal(o.media, true, 'with its video');
  assert.deepEqual(notesPlan(o, here), { video: true, readings: true, height: 720 });
});

test('damaged choices fall back to the usual ones', () => {
  assert.deepEqual(cleanChoices({ kind: 'x', video: 'yes', height: 333 }), cleanChoices({}));
  assert.equal(cleanChoices({ height: 0 }).height, 0, 'Original is a choice');
});

test('without ffmpeg the spreadsheet is made alone, unless a video is asked for', () => {
  const o = cleanChoices({});
  for (const ffmpeg of [false, 'old']) assert.equal(notesPlan(o, { ...here, ffmpeg }).video, false);
  assert.equal(notesPlan({ ...o, video: true }, { ...here, ffmpeg: false }).video, true);
  assert.equal(notesPlan({ ...o, video: false }, here).video, false);
  assert.equal(notesPlan({ ...o, video: true }, { ...here, has: false }).video, false, 'nothing to copy');
});

test('the readings follow the project, and stay out when a voice can’t be put in a file', () => {
  const o = cleanChoices({});
  assert.equal(notesPlan(o, { ...here, tts: false }).readings, false, 'a recorded mix is already in the video');
  assert.equal(notesPlan(o, { ...here, tts: false, readings: true }).readings, true);
  assert.equal(notesPlan(o, { ...here, voices: false, readings: true }).readings, false);
});

test('a smaller video is never made bigger', () => {
  assert.equal(notesPlan(cleanChoices({ height: 1080 }), { ...here, source: 720 }).height, 0);
});

test('an ffmpeg from before reviewers’ videos says so', () => {
  assert.equal(reviewVideoFrom({ burn: true, review: true, original: true }), true);
  assert.equal(reviewVideoFrom({ burn: true, review: true }), 'old', 'it can’t add the original sound');
  assert.equal(reviewVideoFrom({ burn: true }), 'old');
  assert.equal(reviewVideoFrom({ burn: false }), false);
  assert.equal(reviewVideoFrom(null), false);
});

test('the timecode and script aren’t choices, whatever was kept from before', () => {
  assert.deepEqual(cleanChoices({ timecode: false, subs: true }), cleanChoices({}));
  const html = readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /qcVideoTc|qcVideoSubs/);
});

test('the Export window has one QC choice', () => {
  const html = readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
  assert.match(html, /value="exportQc"/);
  assert.doesNotMatch(html, /exportQcNotes/);
});
