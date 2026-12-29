import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HOW_TO, zipName, howTo, saveZip, zipFiles, qcIn, outOfZip } from '../app/js/qczip.js';
import { storeZip } from '../app/js/zip.js';

const file = (name, text = name) => ({ name, blob: new Blob([text]) });
const zip = async (...names) => new File([await storeZip(names.map((n) => file(n)))], 'Back.zip');
// A file handle as the save picker gives.
const handle = () => {
  const h = { name: 'Chosen.zip', parts: [], closed: false, aborted: false };
  h.createWritable = async () => ({ write: async (b) => { h.parts.push(b); }, close: async () => { h.closed = true; }, abort: async () => { h.aborted = true; } });
  return h;
};

test('a package is saved as one zip, with everything in it', async () => {
  const h = handle(), seen = [];
  const name = await saveZip([file(HOW_TO), file('Film.scribecueqc'), file('Film.mp4', 'picture')], { name: zipName('Film'), handle: h, progress: (f) => seen.push(f) });
  assert.equal(name, 'Chosen.zip'); assert.ok(h.closed);
  assert.equal(seen.at(-1), 1); assert.deepEqual(seen, seen.slice().sort((a, b) => a - b));
  const found = qcIn(await zipFiles(new File(h.parts, 'Film QC package.zip')));
  assert.equal(found.review.name, 'Film.scribecueqc');
  assert.equal(await found.video.text(), 'picture'); assert.equal(found.video.type, 'video/mp4');
});

test('stopping while it’s written leaves the file unfinished, not closed', async () => {
  const h = handle();
  await assert.rejects(saveZip([file('a')], { name: 'x', handle: h, progress: (f) => { if (f > 0.5) throw new Error('stopped'); } }), /stopped/);
  assert.ok(h.aborted); assert.equal(h.closed, false);
});

test('a returned zip gives its spreadsheet, whatever a Mac adds', async () => {
  const back = await zip('Film QC package/How to review.txt', '__MACOSX/Film QC package/._Film QC notes.xlsx', 'Film QC package/.DS_Store', 'Film QC package/~$Film QC notes.xlsx', 'Film QC package/Film QC notes.xlsx', 'Film QC package/Film QC video.mp4');
  assert.equal((await outOfZip(back)).name, 'Film QC notes.xlsx');
  await assert.rejects(outOfZip(await zip('a.xlsx', 'b.xlsx')), /more than one spreadsheet/);
  await assert.rejects(outOfZip(await zip('narration.wav')), /no QC package or spreadsheet/);
  await assert.rejects(outOfZip(new File(['not a zip'], 'x.zip')), /no QC package or spreadsheet/);
  const plain = new File(['x'], 'a.scribecueqc');
  assert.equal(await outOfZip(plain), plain);
});

test('a narration zip isn’t taken for a QC package', async () => {
  assert.equal(qcIn(await zipFiles(await zip('a-narration.wav', 'a-alts.wav', 'notes.txt'))), null);
  assert.equal(qcIn(null), null);
});

test('the instructions name what’s in the zip, and match the spreadsheet’s own headings', () => {
  const notes = howTo({ kind: 'notes', main: 'Film QC notes.xlsx', video: 'Film QC video.mp4', timecode: true });
  assert.match(notes, /Film QC notes\.xlsx: /); assert.match(notes, /Film QC video\.mp4: /); assert.match(notes, /matches Start and End/);
  const alone = howTo({ kind: 'notes', main: 'a.xlsx', video: '' });
  assert.match(alone, /sends it separately/); assert.doesNotMatch(alone, /time on the picture/, 'their own video may have none');
  const xlsx = readFileSync(new URL('../app/js/xlsx.js', import.meta.url), 'utf8');
  for (const w of ['Who it’s for', 'QC note', 'Change', 'Reword', 'Remove', 'Add', 'Description', 'Start']) {
    assert.ok(notes.includes(w.replace('’', '\'')), `the instructions say ${w}`); assert.ok(xlsx.includes(w), `the spreadsheet has ${w}`);
  }
  assert.doesNotMatch(notes, /two sound tracks/);
  const two = howTo({ kind: 'notes', main: 'a.xlsx', video: 'a.mp4', timecode: true, original: true });
  assert.match(two, /two sound tracks: "With description" and "Original sound"/); assert.match(two, /VLC: choose Audio, then Audio Track/);
  const pack = howTo({ kind: 'scribecue', main: 'Film.scribecueqc', video: 'Film.mp4' });
  assert.match(pack, /can't be changed/); assert.match(howTo({ kind: 'scribecue', main: 'a', video: '', edits: true }), /also correct/);
  for (const t of [notes, two, pack]) assert.doesNotMatch(t, /[^\x00-\x7f]|(?<!\r)\n/, 'plain letters and line ends that any editor opens');
});
