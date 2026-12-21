import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SharedProject, retype, linkTabs, DOCS } from '../app/js/shared.js';
import { cleanComments } from '../app/js/comments.js';
import * as Y from '../app/vendor/yjs.js';

const uid = (n) => `0000000${n}-0000-4000-8000-000000000000`.slice(-36);
const blocks = () => [
  { uid: uid(1), start: 1, end: 3, text: 'Mara opens a door.', voice: 'v1', comments: cleanComments([{ text: 'Colour?', author: 'Sam', created: '2026-11-08T00:00:00Z' }]) },
  { uid: uid(2), start: 5, end: 7, text: 'She steps outside.', auto: true, notes: 'Softly', edited: { by: 'Kyle', at: '2026-11-08T00:00:00Z', who: 'kyle-browser-1' } },
];
const timeline = () => cleanComments([{ text: 'Music too loud', author: 'Sam', created: '2026-11-08T00:01:00Z', time: 4 }], true);
// Two people, each with their own copy, passing updates both ways.
const pair = () => {
  const a = new SharedProject(), b = new SharedProject();
  a.onUpdate((doc, u, origin) => { if (origin !== 'remote') b.apply(doc, u); });
  b.onUpdate((doc, u, origin) => { if (origin !== 'remote') a.apply(doc, u); });
  return [a, b];
};

test('a project goes in and comes back out the same, leaving local-only parts behind', () => {
  const s = new SharedProject(), list = blocks();
  list[0].pickup = { note: 'again' }; list[0].qcReading = 99; list[0].id = 7; list[1].fit = false;
  s.write(list, timeline());
  const out = s.read();
  assert.deepEqual(out.blocks, blocks().map(({ ...b }) => b));
  assert.deepEqual(out.comments, timeline());
  assert.equal(s.write(list, timeline()), 0, 'writing it again changes nothing');
});

test('edits reach the other copy; only others’ changes are reported', () => {
  const [a, b] = pair(), seen = [], mine = [];
  b.observe((uids, tl) => seen.push([uids, tl]));
  a.observe((uids) => mine.push(uids));
  a.write(blocks(), timeline());
  assert.deepEqual(b.read(), a.read());
  assert.equal(mine.length, 0, 'your own edits are not reported back');
  seen.length = 0;
  const list = a.read().blocks; list[1].text = 'She steps out.'; list[1].start = 4.5;
  a.write(list, timeline(), [uid(2)]);
  assert.deepEqual(seen, [[[uid(2)], false]]);
  assert.equal(b.read().blocks[1].text, 'She steps out.');
});

test('two people typing in the same block keep both their words', () => {
  const [a, b] = pair();
  a.write(blocks(), []);
  // Offline from each other for a moment: both edit block 1, then swap updates.
  const a2 = new SharedProject(), b2 = new SharedProject();
  for (const d of DOCS) { a2.apply(d, a.update(d)); b2.apply(d, a.update(d)); }
  const one = a2.read().blocks, two = b2.read().blocks;
  one[0].text = 'Mara slowly opens a door.'; two[0].text = 'Mara opens a red door.';
  a2.write(one, [], [uid(1)]); b2.write(two, [], [uid(1)]);
  for (const d of DOCS) { a2.apply(d, b2.update(d)); b2.apply(d, a2.update(d)); }
  assert.equal(a2.read().blocks[0].text, 'Mara slowly opens a red door.');
  assert.deepEqual(a2.read(), b2.read());
});

test('blocks and comments that go are removed on both sides; comments added on both are kept', () => {
  const [a, b] = pair();
  a.write(blocks(), timeline());
  const list = b.read().blocks.slice(0, 1);
  list[0].comments = [...list[0].comments, ...cleanComments([{ text: 'Second', author: 'Kyle', created: '2026-11-08T00:02:00Z' }])];
  b.write(list, []);
  assert.deepEqual(a.read().blocks.map((x) => x.uid), [uid(1)]);
  assert.deepEqual(a.read().blocks[0].comments.map((c) => c.text), ['Colour?', 'Second']);
  assert.deepEqual(a.read().comments, [], 'the timeline comment went with the whole-project write');
  // Writing one block leaves the rest, and timeline comments, alone.
  a.write(blocks(), timeline());
  const one = a.read().blocks.filter((x) => x.uid === uid(2));
  one[0].text = 'Changed';
  b.write(one, [], [uid(2)]);
  assert.equal(a.read().blocks.length, 2);
  assert.equal(a.read().comments.length, 1);
});

test('retype changes text at one place', () => {
  const doc = new Y.Doc(), t = doc.getText('t');
  t.insert(0, 'The cat sat.');
  const ops = [];
  t.observe((e) => ops.push(e.delta));
  retype(t, 'The black cat sat.');
  assert.equal(t.toString(), 'The black cat sat.');
  assert.deepEqual(ops[0], [{ retain: 4 }, { insert: 'black ' }]);
  retype(t, '');
  assert.equal(t.toString(), '');
});

test('1,500 blocks over two hours go in quickly enough to split into steps', () => {
  const list = Array.from({ length: 1500 }, (_, i) => ({ uid: crypto.randomUUID(), start: i * 4.8, end: i * 4.8 + 3, text: `Block ${i} describes the scene in some detail.` }));
  const s = new SharedProject(), t = performance.now();
  s.write(list, []);
  const ms = performance.now() - t;
  assert.equal(s.read().blocks.length, 1500);
  assert.ok(ms < 1000, `took ${Math.round(ms)} ms`);
  assert.ok(s.update('script').length < 400_000, `update is ${s.update('script').length} bytes`);
});

test('a tab that opens takes the copy another tab already has, then edits flow both ways', async () => {
  const name = crypto.randomUUID(), tick = () => new Promise((r) => setTimeout(r, 20));
  const a = new SharedProject(), la = linkTabs(a, name, { wait: 30 });
  assert.equal(await la.ready, false, 'nobody else had it open');
  a.write(blocks(), timeline());
  const b = new SharedProject(), lb = linkTabs(b, name, { wait: 500 });
  assert.equal(await lb.ready, true);
  assert.deepEqual(b.read(), a.read());
  const seen = [];
  a.observe((uids) => seen.push(...uids));
  const list = b.read().blocks; list[0].text = 'Mara opens a blue door.';
  b.write(list, timeline(), [uid(1)]);
  await tick();
  assert.equal(a.read().blocks[0].text, 'Mara opens a blue door.');
  assert.deepEqual(seen, [uid(1)]);
  // Typing in the same block from both tabs at once keeps both.
  const one = a.read().blocks, two = b.read().blocks;
  one[0].text = 'Mara slowly opens a blue door.'; two[0].text = 'Mara opens a blue door again.';
  a.write(one, [], [uid(1)]); b.write(two, [], [uid(1)]);
  await tick();
  assert.equal(a.read().blocks[0].text, 'Mara slowly opens a blue door again.');
  assert.deepEqual(a.read(), b.read());
  // Other projects, and damaged messages, are ignored.
  const other = new SharedProject(), lo = linkTabs(other, crypto.randomUUID(), { wait: 30 });
  assert.equal(await lo.ready, false);
  const raw = new BroadcastChannel(`scribecue-shared:${name}`);
  raw.postMessage({ type: 'update', doc: 'script', update: new Uint8Array([1, 2, 3]) }); raw.postMessage('nonsense');
  await tick();
  assert.deepEqual(a.read(), b.read());
  for (const l of [la, lb, lo]) l.stop();
  raw.close();
});

test('a tab still waiting never hands on its empty copy', async () => {
  const name = crypto.randomUUID();
  const a = new SharedProject(), la = linkTabs(a, name, { wait: 300 });
  const b = new SharedProject(), lb = linkTabs(b, name, { wait: 30 });
  assert.equal(await lb.ready, false, 'a has nothing to hand on yet');
  la.stop(); lb.stop();
});

test('undo takes back only your own changes, step by step, and redo puts them back', () => {
  const [a, b] = pair();
  a.write(blocks(), timeline());
  const undo = a.undoer();
  // Step 1: A types in block 1, in several writes, as typing does.
  const one = undo.step();
  for (const text of ['Mara opens a door slowly.', 'Mara opens a door slowly, smiling.']) {
    const list = a.read().blocks; list[0].text = text; a.write(list, timeline(), [uid(1)]);
  }
  // B types in the same block, and moves block 2.
  let list = b.read().blocks; list[0].text = 'Now Mara opens a door slowly, smiling.'; list[1].start = 4;
  b.write(list, timeline());
  // Step 2: A deletes block 2.
  const two = undo.step();
  a.write(a.read().blocks.slice(0, 1), timeline());
  assert.deepEqual(undo.depth(), { script: 2, comments: 0, review: 0 });

  const back2 = undo.undoTo(two);
  assert.deepEqual(back2, { script: 1, comments: 0, review: 0 }, 'block 2 had no comments');
  assert.deepEqual(b.read().blocks.map((x) => [x.uid, x.start]), [[uid(1), 1], [uid(2), 4]], 'block 2 is back, where B moved it');
  const back1 = undo.undoTo(one);
  assert.equal(b.read().blocks[0].text, 'Now Mara opens a door.', 'A’s typing went as one step; B’s word stayed');
  assert.deepEqual(undo.undoTo(one), { script: 0, comments: 0, review: 0 }, 'nothing else of A’s to undo');

  assert.deepEqual(undo.redo(back1), back1);
  assert.equal(b.read().blocks[0].text, 'Now Mara opens a door slowly, smiling.');
  undo.redo(back2);
  assert.equal(b.read().blocks.length, 1);
  assert.deepEqual(a.read(), b.read());
});

test('undo of a comment leaves others’ comments alone', () => {
  const [a, b] = pair();
  a.write(blocks(), timeline());
  const undo = a.undoer();
  const mark = undo.step();
  {
    const l = a.read().blocks;
    l[1].comments = cleanComments([{ text: 'Too fast', author: 'Kyle', created: '2026-11-08T00:03:00Z' }]);
    a.write(l, timeline(), [uid(2)]);
  }
  const l = b.read().blocks;
  l[1].comments = [...l[1].comments, ...cleanComments([{ text: 'Agreed', author: 'Sam', created: '2026-11-08T00:04:00Z' }])];
  b.write(l, timeline(), [uid(2)]);
  undo.undoTo(mark);
  assert.deepEqual(b.read().blocks[1].comments.map((c) => c.text), ['Agreed']);
});

test('a reviewer’s block changes become suggestions; the script stays as it was', () => {
  const [owner, reviewer] = pair();
  owner.write(blocks(), timeline());
  const seen = [];
  owner.observe((uids, tl, suggestions) => seen.push([uids, suggestions]));
  const me = { link: 'rev1', name: 'Sam' };
  const list = reviewer.read().blocks;
  list[0].text = 'Mara opens a red door.';
  list[1].edited = { by: 'Sam', at: '2026-11-09T00:00:00Z' }; // a stamp alone isn't a change
  list.push({ uid: uid(3), start: 9, end: 10, text: 'New block.' });
  reviewer.write(list, timeline(), null, { script: false });
  reviewer.propose(list.slice(1), null, me, 'T'); // block 1 left out: suggested for removal
  assert.equal(owner.read().blocks[0].text, 'Mara opens a door.', 'the script is unchanged');
  const byUid = new Map(owner.readProposals().map((p) => [p.uid, p]));
  assert.deepEqual([...byUid.keys()].sort(), [uid(1), uid(3)]);
  assert.equal(byUid.get(uid(1)).block, null);
  assert.deepEqual(byUid.get(uid(3)), { uid: uid(3), by: 'rev1', name: 'Sam', at: 'T', block: { text: 'New block.', start: 9, end: 10 } });
  assert.deepEqual(seen.at(-1)[1], true, 'the owner hears about suggestions');
  // Changing block 1 instead of removing it replaces that suggestion; changing it back drops it.
  reviewer.propose(list, [uid(1)], me, 'T2');
  assert.equal(owner.proposals.get(uid(1)).block.text, 'Mara opens a red door.');
  list[0].text = 'Mara opens a door.';
  reviewer.propose(list, [uid(1)], me);
  assert.equal(owner.proposals.has(uid(1)), false);
  assert.deepEqual([...reviewer.myProposals('rev1').keys()], [uid(3)]);
  // Accepting or rejecting clears it, for everyone.
  owner.clearProposals([uid(3)]);
  assert.equal(reviewer.readProposals().length, 0);
});

test('the owner’s separate Google key reaches everyone, apart from the blocks and undo', () => {
  const [a, b] = pair(), keys = [], seen = [];
  b.onGoogleKey((k) => keys.push(k));
  b.observe((uids) => seen.push(uids));
  a.write(blocks(), timeline());
  seen.length = 0;
  const undo = a.undoer(); undo.step();
  a.setGoogleKey('separate-test-key');
  assert.equal(b.googleKey(), 'separate-test-key');
  assert.deepEqual(keys, ['separate-test-key']);
  assert.deepEqual(seen, [], 'no block counts as changed');
  assert.deepEqual(b.read(), a.read(), 'the blocks read the same');
  undo.undoTo({ script: 0, comments: 0, review: 0 });
  assert.equal(b.googleKey(), 'separate-test-key', 'undo leaves it');
  a.setGoogleKey('');
  assert.equal(b.googleKey(), '');
  assert.deepEqual(keys, ['separate-test-key', '']);
  // A newcomer gets it with the rest of the script.
  a.setGoogleKey('separate-test-key');
  const c = new SharedProject(); c.apply('script', a.update('script'));
  assert.equal(c.googleKey(), 'separate-test-key');
});

test('the project’s voice reaches everyone, once for each change, and undo leaves it', () => {
  const [a, b] = pair(), voices = [], seen = [];
  b.onVoice((v) => voices.push(v));
  b.onGoogleKey(() => voices.push('key?'));
  b.observe((uids) => seen.push(uids));
  a.write(blocks(), timeline());
  seen.length = 0;
  const undo = a.undoer(); undo.step();
  a.setVoice('google:en-US-Standard-C');
  a.setVoice('google:en-US-Standard-C'); // the same again changes nothing
  assert.equal(b.voice(), 'google:en-US-Standard-C');
  assert.deepEqual(voices, ['google:en-US-Standard-C']);
  assert.deepEqual(seen, [], 'no block counts as changed');
  undo.undoTo({ script: 0, comments: 0, review: 0 });
  assert.equal(b.voice(), 'google:en-US-Standard-C', 'undo leaves it');
  const c = new SharedProject(); c.apply('script', a.update('script'));
  assert.equal(c.voice(), 'google:en-US-Standard-C', 'a newcomer gets it');
});

test('the owner’s base speed and notes setting reach everyone, and undo leaves them', () => {
  const [a, b] = pair(), heard = [];
  b.onBase((v) => heard.push(['base', v]));
  b.onSkipNotes((v) => heard.push(['skip', v]));
  assert.equal(b.base(), null, 'nothing sent yet');
  assert.equal(b.skipNotes(), null);
  a.write(blocks(), timeline());
  const undo = a.undoer(); undo.step();
  a.setBase(1.15);
  a.setBase(1.15); // the same again changes nothing
  a.setSkipNotes(false);
  assert.equal(b.base(), 1.15);
  assert.equal(b.skipNotes(), false, 'false is sent, not left out');
  assert.equal(heard.length, 2);
  a.setSkipNotes(true);
  assert.equal(b.skipNotes(), true);
  undo.undoTo({ script: 0, comments: 0, review: 0 });
  assert.equal(b.base(), 1.15, 'undo leaves it');
  const c = new SharedProject(); c.apply('script', a.update('script'));
  assert.equal(c.base(), 1.15, 'a newcomer gets it');
  assert.equal(c.skipNotes(), true);
});

test('the owner’s project name reaches others', () => {
  const a = new SharedProject(), b = new SharedProject();
  const heard = [];
  b.onName((n) => heard.push(n));
  a.setName('Night shift');
  for (const d of DOCS) b.apply(d, a.update(d), 'relay');
  assert.equal(b.name(), 'Night shift');
  assert.deepEqual(heard, ['Night shift']);
  a.setName('x'.repeat(500));
  assert.equal(a.name().length, 200, 'kept to a sensible length');
});

test('the owner opening a shared project again reads with the voice it already has', async () => {
  const { projectReadingOf } = await import('../app/js/qc.js');
  const copy = new SharedProject();
  assert.equal(projectReadingOf(copy), null, 'no voice yet: the owner sends theirs');
  copy.setVoice('google:en-US-Neural2-F');
  assert.deepEqual(projectReadingOf(copy), { ttsVoice: 'google:en-US-Neural2-F', ttsBase: null, ttsSkipNotes: null });
  copy.setBase(1.1); copy.setSkipNotes(true);
  assert.deepEqual(projectReadingOf(copy), { ttsVoice: 'google:en-US-Neural2-F', ttsBase: 1.1, ttsSkipNotes: true });
  // Kept in this browser and opened again, it has the same voice.
  const again = new SharedProject();
  for (const d of DOCS) again.apply(d, copy.update(d), 'saved');
  assert.equal(projectReadingOf(again).ttsVoice, 'google:en-US-Neural2-F');
  assert.equal(projectReadingOf(null), null);
});
