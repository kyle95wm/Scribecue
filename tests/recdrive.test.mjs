import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sealRecording, openRecording, endedNote, isEnded, sendPlan, sentVideo, NONCE, smallerOffer, sameLength, copyName } from '../app/js/recdrive.js';
import { newKey } from '../app/js/sharedvideo.js';

const P = 'abcdefgh12345678', Q = 'zzzzzzzz12345678';
const DRIVE = { id: 'a'.repeat(33), key: newKey() };
const VIDEO = { id: 'v'.repeat(33), key: newKey(), name: 'Film.mp4', size: 1000, duration: 60 };

test('a sealed recording file opens with its key and project', async () => {
  const json = { scribecueRecording: 1, project: P, version: 2, blocks: [{ start: 1, end: 2, text: 'Ünïcode — fine.' }] };
  const bytes = await sealRecording(DRIVE.key, P, json);
  assert.deepEqual(await openRecording(DRIVE.key, P, bytes), json);
  assert.deepEqual(await openRecording(DRIVE.key, P, bytes.buffer), json, 'an ArrayBuffer, as fetch gives');
});

test('each version gets its own nonce under the same key', async () => {
  const a = await sealRecording(DRIVE.key, P, { v: 1 }), b = await sealRecording(DRIVE.key, P, { v: 1 });
  assert.notDeepEqual(a.subarray(0, NONCE), b.subarray(0, NONCE));
});

test('a recording file is refused with another key, another project, or changed', async () => {
  const bytes = await sealRecording(DRIVE.key, P, { v: 1 });
  await assert.rejects(openRecording(newKey(), P, bytes), { code: 'damaged' });
  await assert.rejects(openRecording(DRIVE.key, Q, bytes), { code: 'damaged' }, 'another project’s file can’t be swapped in');
  const bad = bytes.slice(); bad[bad.length - 1] ^= 1;
  await assert.rejects(openRecording(DRIVE.key, P, bad), { code: 'damaged' });
  await assert.rejects(openRecording(DRIVE.key, P, bytes.subarray(0, 20)), { code: 'damaged' });
  await assert.rejects(openRecording(DRIVE.key, P, new Uint8Array()), { code: 'damaged' });
});

test('the ended note is told apart from a recording file', async () => {
  assert.ok(isEnded(await openRecording(DRIVE.key, P, await sealRecording(DRIVE.key, P, endedNote(P)))));
  assert.ok(!isEnded({ scribecueRecording: 1 }));
  assert.ok(!isEnded(null));
});

test('the first send makes a recording file and sends the video', () => {
  const p = sendPlan({ last: null, open: { name: 'Film.mp4', size: 1000 } });
  assert.equal(p.video, 'send');
  assert.equal(p.drops, null);
  assert.equal(p.drive.id, undefined);
  assert.match(p.drive.key, /^[\w-]{43}$/);
  assert.equal(p.ends, null);
  // A project with recording files from before, sent by hand.
  const q = sendPlan({ last: { id: P, version: 3, sent: [] }, open: { name: 'Film.mp4', size: 1000 } });
  assert.equal(q.video, 'send');
  assert.equal(q.drive.id, undefined);
});

test('a later version updates the same file, and keeps the video sent', () => {
  const p = sendPlan({ last: { id: P, version: 2, drive: DRIVE, video: VIDEO }, open: { name: 'Film.mp4', size: 1000 } });
  assert.deepEqual(p, { video: 'keep', drops: null, drive: DRIVE, ends: null });
});

test('another video open sends it, and drops the old one', () => {
  const p = sendPlan({ last: { id: P, version: 2, drive: DRIVE, video: VIDEO }, open: { name: 'Film v2.mp4', size: 2000 } });
  assert.equal(p.video, 'send');
  assert.deepEqual(p.drops, VIDEO);
  assert.deepEqual(p.drive, DRIVE);
});

test('starting over makes a new recording file, ends the old, and keeps the same video', () => {
  const p = sendPlan({ last: { id: P, version: 4, drive: DRIVE, video: VIDEO }, fresh: true, open: { name: 'Film.mp4', size: 1000 } });
  assert.equal(p.video, 'keep');
  assert.equal(p.drive.id, undefined);
  assert.notEqual(p.drive.key, DRIVE.key);
  assert.deepEqual(p.ends, DRIVE);
});

test('nothing is sent without the video open', () => {
  assert.deepEqual(sendPlan({ last: null, open: null }), { error: 'video' });
});

test('the video’s entry has a safe name and its length', () => {
  const v = sentVideo({ id: VIDEO.id, key: VIDEO.key, file: { name: 'a/b.mp4', size: 5 }, duration: 12.5 });
  assert.deepEqual(v, { id: VIDEO.id, key: VIDEO.key, name: 'a-b.mp4', size: 5, duration: 12.5 });
  assert.equal(sentVideo({ id: 'x', key: 'y', file: { name: 'a.mp4', size: 5 }, duration: NaN }).duration, null);
});

test('a smaller copy sent before isn’t sent again while its video is open', () => {
  const copy = { ...VIDEO, name: 'Film - narrator.mp4', size: 400 };
  const last = { id: P, version: 2, drive: DRIVE, video: copy, source: { name: 'Film.mov', size: 9000 } };
  assert.equal(sendPlan({ last, open: { name: 'Film.mov', size: 9000 } }).video, 'keep');
  assert.equal(sendPlan({ last, open: { name: 'Film - narrator.mp4', size: 400 } }).video, 'keep', 'nor the copy itself');
  const other = sendPlan({ last, open: { name: 'Film v2.mov', size: 9100 } });
  assert.equal(other.video, 'send');
  assert.deepEqual(other.drops, copy);
});

test('a smaller copy is offered for a large or tall video', () => {
  const hour = 3600;
  // 1080p, 10 GB an hour: about 0.6 GB as a copy.
  const big = smallerOffer({ height: 1080, size: 10e9, duration: hour });
  assert.ok(big && big.estimate > 0.5e9 && big.estimate < 0.7e9, String(big?.estimate));
  // 720p, but 5 Mbit/s.
  assert.ok(smallerOffer({ height: 720, size: (5e6 / 8) * hour, duration: hour }));
  // Tall, with the length not known yet: offered, without a size.
  assert.deepEqual(smallerOffer({ height: 2160, size: 5e9 }), { estimate: null });
});

test('a smaller copy isn’t offered when it would hardly be smaller', () => {
  const hour = 3600;
  assert.equal(smallerOffer({ height: 720, size: 1e9, duration: hour }), null, '720p at about 2 Mbit/s');
  assert.equal(smallerOffer({ height: 480, size: 0.3e9, duration: hour }), null);
  assert.equal(smallerOffer({ height: 1080, size: 0.65e9, duration: hour }), null, 'tall, but already small');
  assert.equal(smallerOffer({}), null, 'nothing known');
});

test('a copy must be as long as its video', () => {
  assert.ok(sameLength(3600, 3600.04));
  assert.ok(!sameLength(3600, 3600.2));
  assert.ok(!sameLength(3600, NaN));
  assert.ok(!sameLength(undefined, 3600));
});

test('the copy is named after its video', () => {
  assert.equal(copyName('Film.final.mov'), 'Film.final - narrator.mp4');
  assert.equal(copyName('Film'), 'Film - narrator.mp4');
});

test('a fetched version is offered only when it’s newer and this project’s', async () => {
  const { versionStep } = await import('../app/js/recdrive.js');
  const have = { project: P, version: 2 };
  assert.equal(versionStep(have, { scribecueRecording: 1, project: P, version: 3 }), 'newer');
  assert.equal(versionStep(have, { scribecueRecording: 1, project: P, version: 2 }), 'none');
  assert.equal(versionStep(have, { scribecueRecording: 1, project: P, version: 1 }), 'none', 'an older one leaves the session as it is');
  assert.equal(versionStep(have, { scribecueRecording: 1, project: Q, version: 9 }), 'other');
  assert.equal(versionStep(have, endedNote(P)), 'ended');
  assert.equal(versionStep(have, null), 'other');
  assert.equal(versionStep({ project: P }, { project: P, version: 2 }), 'newer', 'a file without a version counts as 1');
});

test('only Drive’s definite answers say a video is gone', async () => {
  const { driveAnswer } = await import('../app/js/recdrive.js');
  const file = (video) => ({ scribecueRecording: 1, project: P, version: 2, ...(video ? { video: { id: video } } : {}) });
  assert.equal(driveAnswer({ status: 404, video: 'v1' }), 'gone');
  assert.equal(driveAnswer({ status: 200, json: endedNote(P), video: 'v1' }), 'gone', 'the writer started over');
  assert.equal(driveAnswer({ status: 200, json: file('v2'), video: 'v1' }), 'gone', 'another video is sent now');
  assert.equal(driveAnswer({ status: 200, json: file('v1'), video: 'v1' }), 'here');
  for (const status of [0, 403, 429, 500, 503]) assert.equal(driveAnswer({ status, video: 'v1' }), 'unknown', `status ${status}`);
  assert.equal(driveAnswer({ status: 200, json: null, video: 'v1' }), 'unknown', 'a file that couldn’t be opened');
});

test('a video is removed after two answers a day apart, and 14 days unopened', async () => {
  const { tidyStep, tidyDue, DAY } = await import('../app/js/recdrive.js');
  const t0 = 100 * DAY;
  const old = { opened: t0 - 20 * DAY, gone: null };
  // The first "gone" is only noted.
  let s = tidyStep(old, 'gone', { now: t0 });
  assert.equal(s.remove, false);
  assert.equal(s.entry.gone, t0);
  // Not until a day later.
  assert.equal(tidyStep(s.entry, 'gone', { now: t0 + DAY - 1 }).remove, false);
  assert.equal(tidyStep(s.entry, 'gone', { now: t0 + DAY }).remove, true);
  // Not while the recording is open.
  assert.equal(tidyStep(s.entry, 'gone', { now: t0 + DAY, open: true }).remove, false);
  // Not if it was opened in the last 14 days.
  const recent = { ...s.entry, opened: t0 - 12 * DAY };
  assert.equal(tidyStep(recent, 'gone', { now: t0 + DAY }).remove, false);
  assert.equal(tidyStep(recent, 'gone', { now: t0 + 2 * DAY - 1 }).remove, false);
  assert.equal(tidyStep(recent, 'gone', { now: t0 + 2 * DAY }).remove, true, 'once 14 days have passed');
  // Not knowing changes nothing; Drive answering starts again.
  assert.deepEqual(tidyStep(s.entry, 'unknown', { now: t0 + 5 * DAY }), { entry: s.entry, remove: false });
  s = tidyStep(s.entry, 'here', { now: t0 + 5 * DAY });
  assert.equal(s.entry.gone, null);
  assert.equal(tidyStep(s.entry, 'gone', { now: t0 + 6 * DAY }).remove, false, 'two answers again');
  assert.equal(tidyDue(0, t0), true);
  assert.equal(tidyDue(t0 - DAY + 1, t0), false);
  assert.equal(tidyDue(t0 - DAY, t0), true);
});
