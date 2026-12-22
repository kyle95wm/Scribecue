import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanEvery, everyIn, blockSay, usedSay, editEvery, changeEvery, everyWords, MAX_EVERY } from '../app/js/saywords.js';
import { soundsLike } from '../app/js/tts.js';
import { toProject, fromProject } from '../app/js/project.js';
import { buildReview, readReview, reviewReading, readingKey, withProjectReading } from '../app/js/qc.js';
import { knownWords } from '../app/js/proofing.js';
import { exportSettings, readSettingsFile } from '../app/js/settingsfile.js';
import { SharedProject, DOCS } from '../app/js/shared.js';

const NAME = ['Siobhan Ng', 'shiv-awn ing'], list = [NAME, ['York', 'yawk'], ['New York', 'noo yawk']];

test('a word for every project is said in any block that has it', () => {
  assert.equal(soundsLike('SIOBHAN NG leaves New York.', blockSay('SIOBHAN NG leaves New York.', undefined, list)), 'shiv-awn ing leaves noo yawk.');
  assert.deepEqual(blockSay('Yorkshire.', undefined, list), [], 'part of a word is left alone');
  assert.deepEqual(everyIn('In York, not york.', list), [['York', 'yawk']], 'once each');
  const own = [['Mara', 'mah-ra']];
  assert.equal(blockSay('Mara arrives.', own, list), own, 'a block without any keeps its own words as they are');
});

test('a block’s own sound for a word wins', () => {
  const say = blockSay('Siobhan Ng is in York.', [['siobhan ng', 'she-vaughn']], list);
  assert.deepEqual(say, [['York', 'yawk'], ['siobhan ng', 'she-vaughn']]);
});

test('the list is made safe: once a word, nothing empty or malformed', () => {
  assert.deepEqual(cleanEvery([['A', 'ay'], ['a', 'ah'], ['', 'x'], ['B', ' '], 'C', [1, 2], [' D  E ', 'dee']]), [['a', 'ah'], ['D E', 'dee']]);
  assert.deepEqual(cleanEvery('nope'), []);
  assert.equal(cleanEvery(Array.from({ length: 900 }, (_, i) => [`w${i}`, 'x'])).length, MAX_EVERY);
});

test('leaving a window changes only the words it showed', () => {
  assert.deepEqual(editEvery(list, [NAME], []), list.slice(1), 'taken out');
  assert.deepEqual(editEvery(list, [NAME], [['Siobhan Ng', 'shiv ing'], ['Mara', 'mah-ra']]), [['Siobhan Ng', 'shiv ing'], ...list.slice(1), ['Mara', 'mah-ra']]);
  assert.deepEqual(editEvery(list, [], []), list);
});

test('the list is kept in this browser, and says when it can’t be', () => {
  const m = new Map(), was = globalThis.localStorage;
  const store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  Object.defineProperty(globalThis, 'localStorage', { value: store, configurable: true, writable: true });
  try {
    assert.equal(changeEvery((l) => [...l, NAME]), true);
    assert.deepEqual(everyWords(), [NAME]);
    assert.equal(changeEvery((l) => l), false);
    // Another tab added one meanwhile: it stays.
    m.set('scribecue.say', JSON.stringify({ words: [NAME, ['York', 'yawk']] }));
    changeEvery((l) => [...l, ['Mara', 'mah-ra']]);
    assert.deepEqual(everyWords().map(([w]) => w), ['Siobhan Ng', 'York', 'Mara']);
    // It goes with the settings.
    const file = readSettingsFile(JSON.parse(JSON.stringify(exportSettings(store))));
    assert.equal(file.values.get('say').words.length, 3);
    store.setItem = () => { throw new Error('full'); };
    assert.equal(changeEvery(() => []), null);
    assert.equal(everyWords().length, 3);
  } finally { Object.defineProperty(globalThis, 'localStorage', { value: was, configurable: true, writable: true }); }
});

test('a project carries only the words its script uses', () => {
  const blocks = [{ start: 1, end: 2, text: 'Siobhan Ng waves.' }], used = usedSay(list, blocks);
  assert.deepEqual(used, [NAME]);
  const p = fromProject(JSON.parse(JSON.stringify(toProject({ blocks, settings: { ttsSay: used } }))));
  assert.deepEqual(p.settings.ttsSay, [NAME]);
  assert.equal(fromProject(toProject({ blocks, settings: { ttsSay: 'x' } })).settings.ttsSay, undefined);
});

test('a QC package plays its readings with the words, whatever the reviewer’s own list', async () => {
  const blocks = [{ start: 1, end: 2, text: 'Siobhan Ng waves.' }, { start: 3, end: 4, text: 'A door.' }];
  const make = async () => ({ blob: new Blob([new Uint8Array(100)]), secs: 1, voice: 'kokoro:bf_emma' });
  const settings = { mode: 'qc', ttsVoice: 'kokoro:bf_emma', ttsBase: 1 };
  const r = await readReview(await buildReview(toProject({ blocks, settings: { ...settings, ttsSay: [NAME] } }), make));
  assert.ok(reviewReading(r, blocks[0], r.parsed.settings));
  assert.equal(reviewReading(r, blocks[0], settings), null, 'said another way is another reading');
  assert.ok(reviewReading(r, blocks[1], settings), 'a block without the words is the same');
  // Packages with none are as before, for older versions.
  assert.equal(readingKey(blocks[0], { ...settings, ttsSay: [['Mara', 'x']] }), readingKey(blocks[0], settings));
  const version = async (s) => JSON.parse(/\{"review".*\}/s.exec(await (await buildReview(toProject({ blocks, settings: s }), make)).text())[0]).review;
  assert.equal(await version(settings), 2);
  assert.equal(await version({ ...settings, ttsSay: [NAME] }), 7);
});

test('the owner’s words reach everyone in a shared project', () => {
  const a = new SharedProject(), b = new SharedProject();
  let heard = 0;
  b.onSay(() => heard++);
  a.setSay([NAME]);
  for (const d of DOCS) b.apply(d, a.update(d), 'relay');
  assert.deepEqual(b.say(), [NAME]);
  assert.equal(heard, 1);
  const qc = withProjectReading({ ttsVoice: 'v', ttsBase: 1 }, { ttsSay: b.say() });
  assert.deepEqual(qc.ttsSay, [NAME]);
  assert.equal(withProjectReading(qc, { ttsSay: [NAME] }), null, 'the same again changes nothing');
  a.setSay([]);
  for (const d of DOCS) b.apply(d, a.update(d), 'relay');
  assert.deepEqual(b.say(), []);
});

test('the spelling check takes the words as right', () => {
  assert.ok(knownWords({ say: [NAME] }).has('siobhan'));
});
