import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toProject, fromProject, sameMedia, PROJECT_FORMAT, rowNotes, cleanOwnRecording } from '../app/js/project.js';

const state = {
  app: '0.10.0',
  blocks: [
    { id: 7, start: 3, end: 6.2, text: 'Bands of teal.', speed: 1.15, pinned: true, dip: 0 },
    { id: 8, start: 11.5, end: 14, text: 'The colours fold.', voice: 'kokoro:bf_emma', auto: true, say: [['colours', 'kul-ers']], vol: 140 },
    { id: 9, start: 20, end: 23, text: 'Fitted.', speed: 0.83, fit: true, dipBy: -4, vol: 60 },
    { id: 10, start: 25, end: 26, text: 'Old.', dip: 12 },
  ],
  media: { name: 'lights.mkv', size: 2376368, duration: 60.02 },
  settings: { mode: 'write', offset: 0.2, ttsSpeed: 1, ttsBase: 1.05, ttsVoice: 'piper:en_US-lessac-medium',
    ttsDuck: true, ttsDipDb: 13, ttsDipFade: 0.5, ttsMix: -0.25 },
  view: { playhead: 21.6, selected: 1 },
};

test('a project keeps blocks, their speeds, voices, dips and auto ends, settings, view and media', () => {
  const saved = JSON.parse(JSON.stringify(toProject(state)));
  assert.equal(saved.scribecue, PROJECT_FORMAT);
  assert.equal(saved.app, '0.10.0');
  assert.ok(!('id' in saved.blocks[0]), 'block ids are internal and not saved');
  const p = fromProject(saved);
  assert.deepEqual(p.blocks, [
    { start: 3, end: 6.2, text: 'Bands of teal.', speed: 1.15, dip: 0, pinned: true },
    { start: 11.5, end: 14, text: 'The colours fold.', voice: 'kokoro:bf_emma', vol: 140, auto: true, say: [['colours', 'kul-ers']] },
    { start: 20, end: 23, text: 'Fitted.', speed: 0.83, dipBy: -4, vol: 60, fit: true },
    { start: 25, end: 26, text: 'Old.', dip: 12 },
  ]);
  const bad = fromProject({ ...saved, blocks: [{ start: 0, end: 1, text: 'x', dipBy: 41, vol: 300 }, { start: 0, end: 1, text: 'y', dipBy: 2.5, vol: 10 }] });
  assert.deepEqual(bad.blocks.map((b) => [b.dipBy, b.vol]), [[undefined, undefined], [undefined, undefined]]);
  assert.deepEqual(p.settings, state.settings);
  assert.deepEqual(p.view, state.view);
  assert.deepEqual(p.media, state.media);
});

test('the dip and the Video / TTS slider come back only when they make sense', () => {
  const saved = JSON.parse(JSON.stringify(toProject(state)));
  const s = (settings) => fromProject({ ...saved, settings }).settings;
  assert.deepEqual(s({ ttsDuck: false, ttsDipDb: 40, ttsDipFade: 0, ttsMix: 1 }), { ttsDuck: false, ttsDipDb: 40, ttsDipFade: 0, ttsMix: 1 });
  assert.deepEqual(s({ ttsDuck: 'yes', ttsDipDb: 0, ttsDipFade: 9, ttsMix: -2 }), {}, 'nonsense is left out');
  assert.deepEqual(s({ ttsDipDb: 12.5 }), {}, 'whole dB only');
  assert.deepEqual(s({}), {}, 'older projects have none, and leave the settings alone');
});

test('a project can keep text to speech off for itself', () => {
  const saved = JSON.parse(JSON.stringify(toProject(state)));
  const s = (settings) => fromProject({ ...saved, settings }).settings;
  assert.deepEqual(s({ ttsOff: true }), { ttsOff: true });
  assert.deepEqual(s({ ttsOff: false }), {}, 'on is the usual, so it isn’t kept');
  assert.deepEqual(s({ ttsOff: 'yes' }), {});
});

test('files that are not projects, or are from a newer version, are refused with a reason', () => {
  assert.throws(() => fromProject({ blocks: [] }), /isn’t a Scribecue project/);
  assert.throws(() => fromProject(null), /isn’t a Scribecue project/);
  assert.throws(() => fromProject({ scribecue: PROJECT_FORMAT + 1, blocks: [] }), /newer version/);
  assert.throws(() => fromProject({ scribecue: 1 }), /no blocks/);
});

test('damaged blocks and settings are dropped or repaired rather than breaking the project', () => {
  const p = fromProject({
    scribecue: 1,
    blocks: [{ start: 5, end: 4, text: 'end before start' }, { start: 'x', end: 2 }, null, { start: 1, end: 2 }],
    settings: { mode: 'subtitles', offset: 'lots', ttsVoice: '' },
    view: { playhead: -3, selected: 1.5 },
    media: { size: 3 },
  });
  assert.deepEqual(p.blocks, [{ start: 1, end: 2, text: '' }, { start: 5, end: 5, text: 'end before start' }]);
  assert.deepEqual(p.settings, {});
  assert.deepEqual(p.view, { playhead: 0 });
  assert.equal(p.media, null);
});

test('the saved video is recognised by name and size', () => {
  const saved = { name: 'lights.mkv', size: 100 };
  assert.equal(sameMedia(saved, { name: 'lights.mkv', size: 100 }), true);
  assert.equal(sameMedia(saved, { name: 'lights.mkv', size: 99 }), false);
  assert.equal(sameMedia(saved, { name: 'other.mkv', size: 100 }), false);
  assert.equal(sameMedia(null, { name: 'anything.mp4', size: 1 }), true);
});

test('damaged sounds like words are dropped', () => {
  const p = fromProject({ scribecue: 1, blocks: [{ start: 1, end: 2, text: 'A', say: [['A', 'ay'], ['', 'x'], ['B'], 'C', [' D ', ' dee ']] }, { start: 3, end: 4, say: 'nope' }] });
  assert.deepEqual(p.blocks[0].say, [['A', 'ay'], ['D', 'dee']]);
  assert.equal(p.blocks[1].say, undefined);
});

test('project notes for AI help are kept, and left out when empty', () => {
  const p = fromProject(JSON.parse(JSON.stringify(toProject({ ...state, notes: 'Mara: red coat.' }))));
  assert.equal(p.notes, 'Mara: red coat.');
  assert.ok(!('notes' in toProject({ ...state, notes: '  ' })));
  assert.equal(fromProject({ scribecue: 1, blocks: [] }).notes, '');
  assert.equal(fromProject({ scribecue: 1, blocks: [], notes: 42 }).notes, '');
});

test('a project keeps its pickup marks and its recording files’ id, version and lines sent', () => {
  const recording = { id: 'abcdefgh12345678', version: 2, sent: [{ start: 1, end: 2, text: 'A.', extra: 1 }] };
  const p = fromProject(JSON.parse(JSON.stringify(toProject({ blocks: [{ start: 1, end: 2, text: 'A.', pickup: { note: 'Siobhan: shi-VAWN' } }, { start: 3, end: 4, text: 'B.' }], recording }))));
  assert.deepEqual(p.blocks.map((b) => b.pickup || null), [{ note: 'Siobhan: shi-VAWN' }, null]);
  assert.deepEqual(p.recording, { id: 'abcdefgh12345678', version: 2, sent: [{ start: 1, end: 2, text: 'A.' }] });
  assert.equal(fromProject({ scribecue: 1, blocks: [], recording: { id: 'nope' } }).recording, null);
  // Each line keeps its block's id, if it's one; anything else is dropped.
  const uid = '11111111-1111-4111-8111-111111111111';
  const ids = fromProject(JSON.parse(JSON.stringify(toProject({ blocks: [], recording: { ...recording, sent: [{ start: 1, end: 2, text: 'A.', uid }, { start: 3, end: 4, text: 'B.', uid: 'x' }] } }))));
  assert.deepEqual(ids.recording.sent, [{ start: 1, end: 2, text: 'A.', uid }, { start: 3, end: 4, text: 'B.' }]);
  assert.equal(fromProject(JSON.parse(JSON.stringify(toProject({ blocks: [], recording: { ...recording, grace: 1 } })))).recording.grace, 1, 'the next recording file starts from the same grace');
  assert.equal(fromProject(JSON.parse(JSON.stringify(toProject({ blocks: [], recording: { ...recording, grace: 7 } })))).recording.grace, undefined);
  assert.equal(fromProject({ scribecue: 1, blocks: [] }).recording, null, 'projects from before recording files');
});

test('a project keeps where its recording file and video were sent through Drive', () => {
  const drive = { id: 'a'.repeat(33), key: 'k'.repeat(43) };
  const video = { id: 'v'.repeat(33), key: 'q'.repeat(43), name: 'Film narrator.mp4', size: 1_100_000_000, duration: 60 };
  const recording = { id: 'abcdefgh12345678', version: 3, sent: [], drive, video };
  const p = fromProject(JSON.parse(JSON.stringify(toProject({ blocks: [{ start: 1, end: 2, text: 'A.' }], recording }))));
  assert.deepEqual(p.recording, recording);
  const bad = fromProject({ scribecue: 1, blocks: [], recording: { ...recording, drive: { id: 'x' }, video: { ...video, size: -1 } } });
  assert.deepEqual(bad.recording, { id: 'abcdefgh12345678', version: 3, sent: [] }, 'fields that aren’t whole are dropped');
});

test('a project keeps the video a smaller copy was made from', () => {
  const drive = { id: 'a'.repeat(33), key: 'k'.repeat(43) };
  const video = { id: 'v'.repeat(33), key: 'q'.repeat(43), name: 'Film - narrator.mp4', size: 600_000_000, duration: 60 };
  const recording = { id: 'abcdefgh12345678', version: 1, sent: [], drive, video, source: { name: 'Film.mov', size: 9_000_000_000 } };
  assert.deepEqual(fromProject(JSON.parse(JSON.stringify(toProject({ blocks: [], recording })))).recording, recording);
  const { video: _, ...noVideo } = recording;
  assert.equal(fromProject(JSON.parse(JSON.stringify(toProject({ blocks: [], recording: noVideo })))).recording.source, undefined, 'only with a video sent');
});

test('persistent project and block identities survive file and QC round trips', async () => {
  const { newIdentity, validIdentity } = await import('../app/js/project.js');
  const { resaveReview, openReview } = await import('../app/js/qc.js');
  const projectId = newIdentity(), uid = newIdentity();
  assert.ok(validIdentity(uid));
  assert.notEqual(uid, projectId);
  const saved = toProject({ ...state, projectId, blocks: [{ ...state.blocks[0], uid }] });
  const p = fromProject(JSON.parse(JSON.stringify(saved)));
  assert.equal(p.projectId, projectId);
  assert.equal(p.blocks[0].uid, uid);
  const packaged = resaveReview({ file: new Blob(['SCQC0001']), audioEnd: 8, readings: [], permissions: { allowEdits: true } }, saved);
  const review = await openReview(packaged);
  assert.equal(review.parsed.projectId, projectId);
  assert.equal(review.parsed.blocks[0].uid, uid);
  assert.ok(!('id' in saved.blocks[0]), 'temporary editor ids remain private to the session');
});

test('legacy files stay readable; invalid identities are dropped and duplicates refused', async () => {
  const { newIdentity } = await import('../app/js/project.js');
  const uid = newIdentity();
  const block = { uid, start: 1, end: 2, text: 'A' };
  assert.throws(() => fromProject({ scribecue: 1, blocks: [block, block] }), /same identity/);
  const p = fromProject({ scribecue: 1, projectId: 'wrong', blocks: [{ ...block, uid: 'wrong' }] });
  assert.ok(!('projectId' in p));
  assert.ok(!('uid' in p.blocks[0]));
  assert.ok(!('projectId' in fromProject(toProject(state))));
});

test('authoring projects keep only a valid original-readings reference, never permission flags', () => {
  const baselineId='a'.repeat(64);
  const saved=toProject({...state,reviewAudio:{baselineId,allowEdits:true,owner:true}});
  assert.deepEqual(fromProject(saved).reviewAudio,{baselineId});
  assert.throws(()=>fromProject({...saved,reviewAudio:{baselineId:'bad'}}),/reference is damaged/);
});

test('a project keeps each block’s notes for the narrator, and drops blank or malformed ones', () => {
  const blocks = [{ start: 1, end: 2, text: 'A.', notes: 'Siobhan: shi-VAWN.\nWarm, unhurried.' }, { start: 3, end: 4, text: 'B.', notes: '   ' }, { start: 5, end: 6, text: 'C.' }];
  const saved = JSON.parse(JSON.stringify(toProject({ blocks })));
  assert.ok(!('notes' in saved.blocks[1]), 'blank notes are not saved');
  const p = fromProject({ ...saved, blocks: [...saved.blocks, { start: 7, end: 8, text: 'D.', notes: 42 }] });
  assert.deepEqual(p.blocks.map((b) => b.notes ?? null), ['Siobhan: shi-VAWN.\nWarm, unhurried.', null, null, null]);
  assert.equal(fromProject({ ...saved, blocks: [{ start: 1, end: 2, text: 'A.', notes: 'x'.repeat(3000) }] }).blocks[0].notes.length, 2000);
});

test('an extended block keeps the length it had by hand', () => {
  const blocks = [{ start: 1, end: 1.1, text: 'a', extended: true, ownSecs: 4 }, { start: 3, end: 4, text: 'b', ownSecs: -1 }];
  const back = fromProject(JSON.parse(JSON.stringify(toProject({ ...state, blocks }))));
  assert.equal(back.blocks[0].ownSecs, 4);
  assert.equal('ownSecs' in back.blocks[1], false);
});

test('an AI draft keeps its tag until it’s checked', () => {
  const saved = JSON.parse(JSON.stringify(toProject({ ...state, blocks: [{ id: 1, start: 0, end: 2, text: 'A door opens.', ai: true }, { id: 2, start: 3, end: 4, text: 'Checked.', ai: false }] })));
  assert.equal(saved.blocks[0].ai, true);
  assert.ok(!('ai' in saved.blocks[1]));
  const p = fromProject({ ...saved, blocks: [...saved.blocks, { start: 5, end: 6, text: 'x', ai: 'yes' }] });
  assert.deepEqual(p.blocks.map((b) => b.ai), [true, undefined, undefined]);
});

test('what speech to text heard under an AI draft is kept only while it’s a draft', () => {
  const saved = JSON.parse(JSON.stringify(toProject({ ...state, blocks: [
    { id: 1, start: 0, end: 2, text: 'A door opens.', ai: true, heard: 'Over here!' },
    { id: 2, start: 3, end: 4, text: 'Checked.', heard: 'stale' },
  ] })));
  assert.equal(saved.blocks[0].heard, 'Over here!');
  assert.ok(!('heard' in saved.blocks[1]));
  assert.deepEqual(fromProject(saved).blocks.map((b) => b.heard), ['Over here!', undefined]);
});

test('scene summaries are saved with the project', () => {
  const scenes = [{ start: 0, end: 150, text: 'Mara arrives.', edited: true }, { start: 150, end: 300, text: '' }];
  const saved = JSON.parse(JSON.stringify(toProject({ ...state, scenes })));
  assert.deepEqual(fromProject(saved).scenes, scenes);
  assert.ok(!('scenes' in JSON.parse(JSON.stringify(toProject(state)))), 'none, none saved');
  assert.deepEqual(fromProject({ ...saved, scenes: [{ start: 'x' }] }).scenes, []);
});

test('a project keeps the dialogue lane’s edits, and leaves them out when there are none', () => {
  const dialogueEdits = { 'track|0|en|': { '4000|Raindrops on roses': { cut: true }, '1000|Hello.': { start: 1.4, end: 2.5 } } };
  const saved = JSON.parse(JSON.stringify(toProject({ ...state, dialogueEdits })));
  assert.deepEqual(saved.dialogueEdits, dialogueEdits);
  assert.deepEqual(fromProject(saved).dialogueEdits, dialogueEdits);
  assert.equal('dialogueEdits' in toProject(state), false);
  assert.deepEqual(fromProject(toProject(state)).dialogueEdits, {});
});

test('a project never saved goes by its shared name, then its video', async () => {
  const { projectTitle, shownName, UNTITLED } = await import('../app/js/project.js');
  assert.equal(projectTitle('Pilot.scribecue', 'Shared', 'film.mp4'), 'Pilot');
  assert.equal(projectTitle(UNTITLED, 'Episode 3', 'film.mp4'), 'Episode 3');
  assert.equal(projectTitle(UNTITLED, 'Ep. 3'), 'Ep. 3');
  assert.equal(projectTitle(UNTITLED, '', 'film.mp4'), 'film');
  assert.equal(projectTitle(UNTITLED), '');
  assert.equal(shownName(UNTITLED, 'Episode 3'), 'Episode 3');
  assert.equal(shownName(UNTITLED), 'Untitled');
  assert.equal(shownName('Pilot.scribecue', 'Episode 3'), 'Pilot.scribecue');
});

test('a block’s notes fit on one line for its row in the list', () => {
  assert.equal(rowNotes('Siobhan: shi-VAWN.\nWarm,   unhurried.'), 'Siobhan: shi-VAWN. / Warm, unhurried.');
  assert.equal(rowNotes('\n\n  Hold for the door  \n\n'), 'Hold for the door');
  assert.equal(rowNotes(''), '');
  assert.equal(rowNotes('   \n '), '');
  assert.equal(rowNotes(undefined), '');
  assert.equal(rowNotes('x'.repeat(5000)).length, 300);
});

test('a project keeps its blocks’ script fixes', () => {
  const fix = { from: ['Jon walks in.'], to: 'John walks in.' };
  const p = fromProject(JSON.parse(JSON.stringify(toProject({ blocks: [{ start: 1, end: 2, text: 'John walks in.', fix }, { start: 3, end: 4, text: 'B.', fix: { from: 'x' } }] }))));
  assert.deepEqual(p.blocks.map((b) => b.fix || null), [fix, null]);
});

test('a project keeps your own recording of it, apart from its recording files', () => {
  const ownRecording = { id: 'abcdefghij012345', version: 2, sent: [{ start: 1, end: 2, text: 'New.', uid: '00000000-0000-4000-8000-000000000001' }], before: [{ start: 1, end: 2, text: 'Old.' }] };
  const p = fromProject(JSON.parse(JSON.stringify(toProject({ ...state, ownRecording }))));
  assert.deepEqual(p.ownRecording, ownRecording);
  assert.equal(p.recording, null);
  assert.equal(fromProject(JSON.parse(JSON.stringify(toProject(state)))).ownRecording, null);
});

test('your own recording is checked when read', () => {
  assert.equal(cleanOwnRecording({ id: 'short', version: 1 }), null);
  assert.deepEqual(cleanOwnRecording({ id: 'abcdefghij012345', version: 1, sent: [], start: 3600, grace: 1 }),
    { id: 'abcdefghij012345', version: 1, sent: [], before: null, start: 3600, grace: 1 });
  assert.deepEqual(cleanOwnRecording({ id: 'abcdefghij012345', version: 1, sent: [], start: -1, grace: 0.7 }),
    { id: 'abcdefghij012345', version: 1, sent: [], before: null }, 'a start or grace that can’t be right is asked again');
  assert.equal(cleanOwnRecording('x'), null);
  assert.deepEqual(cleanOwnRecording({ id: 'abcdefghij012345', version: -3, sent: [{ start: 'x' }, { start: 0, end: 1, text: 'A.', uid: 'bad' }], before: [] }),
    { id: 'abcdefghij012345', version: 1, sent: [{ start: 0, end: 1, text: 'A.' }], before: null });
});
