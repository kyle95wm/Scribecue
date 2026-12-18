import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanProjectVideo, projectVideo, isCopy, inDriveAlready, mediaFor, smallName, windowText } from '../app/js/projectvideo.js';
import { newKey } from '../app/js/sharedvideo.js';
import { toProject, fromProject } from '../app/js/project.js';

const FULL = { name: 'Film.mov', size: 5e9, type: 'video/quicktime' };
const SMALL = { name: 'Film - 720p.mp4', size: 9e8, type: 'video/mp4' };
const at = { id: 'v'.repeat(33), key: newKey() };
const asIs = projectVideo({ ...at, file: FULL, duration: 3600 }, 1);
const copy = projectVideo({ ...at, file: SMALL, duration: 3600, source: { name: FULL.name, size: FULL.size, duration: 3600 } }, 1);

test('a project keeps where its video is in Google Drive', () => {
  for (const v of [asIs, copy]) {
    const p = fromProject(JSON.parse(JSON.stringify(toProject({ blocks: [], driveVideo: v }))));
    assert.deepEqual(p.driveVideo, v);
  }
  assert.equal(fromProject({ scribecue: 1, blocks: [] }).driveVideo, null, 'projects from before');
  assert.equal('driveVideo' in toProject({ blocks: [] }), false);
});

test('damaged details are dropped, and a damaged source alone', () => {
  for (const bad of [null, 'x', {}, { ...asIs, id: '../x' }, { ...asIs, key: 'short' }, { ...asIs, size: -1 }]) assert.equal(cleanProjectVideo(bad), null);
  assert.deepEqual(cleanProjectVideo({ ...asIs, source: { name: 'Film.mov' } }), asIs);
});

test('with the smaller copy open, the project still names the full video', () => {
  assert.equal(isCopy(copy, SMALL), true);
  assert.equal(isCopy(copy, FULL), false);
  assert.equal(isCopy(asIs, FULL), false);
  assert.equal(isCopy(null, FULL), false);
  assert.deepEqual(mediaFor(copy, SMALL, 3600.02), { name: 'Film.mov', size: 5e9, duration: 3600 });
  assert.deepEqual(mediaFor(copy, { name: 'Other.mp4', size: 5 }, 9), { name: 'Other.mp4', size: 5, duration: 9 });
  assert.deepEqual(mediaFor(null, FULL), { name: 'Film.mov', size: 5e9, duration: null });
});

test('the full video counts as added when its smaller copy was', () => {
  assert.equal(inDriveAlready(copy, FULL), true);
  assert.equal(inDriveAlready(copy, SMALL), true);
  assert.equal(inDriveAlready(asIs, { ...FULL, size: 1 }), false);
  assert.equal(inDriveAlready(null, FULL), false);
  assert.equal(inDriveAlready(asIs, null), false);
});

test('the window says what’s there, and what can be done', () => {
  assert.deepEqual(windowText({ openKeys: '⌘⇧O' }), { now: 'Open the video first, with ⌘⇧O. Then add it here.', go: '', remove: false });
  assert.deepEqual(windowText({ open: FULL }), { now: 'Film.mov, 5.0 GB, isn’t in your Google Drive yet.', go: 'Add the video', remove: false });
  assert.deepEqual(windowText({ video: asIs, open: FULL }), { now: 'Film.mov, 5.0 GB, is in your Google Drive.', go: '', remove: true });
  assert.equal(windowText({ video: copy, open: null }).now, 'Film - 720p.mp4, 900 MB, is in your Google Drive. It’s a smaller copy of Film.mov.');
  const other = windowText({ video: asIs, open: { name: 'Film v2.mov', size: 6e9 } });
  assert.match(other.now, /The video open now is Film v2\.mov, 6\.0 GB\.$/);
  assert.equal(other.go, 'Use this video instead');
  assert.equal(other.remove, true);
});

test('the smaller copy is named after the video', () => assert.equal(smallName('My.Film.mov', 720), 'My.Film - 720p.mp4'));
