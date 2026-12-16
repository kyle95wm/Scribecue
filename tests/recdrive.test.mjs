import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sealRecording, openRecording, endedNote, isEnded, sendPlan, sentVideo, NONCE } from '../app/js/recdrive.js';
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
