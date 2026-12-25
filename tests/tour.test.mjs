import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, stepsFor, loop, LOOP_STEP } from '../app/js/tour.js';

test('the tour covers both modes, privacy and how to find it again', () => {
  for (const s of STEPS) {
    assert.ok(s.title && s.text('write') && s.text('transcribe'));
  }
  const titles = STEPS.map((s) => (typeof s.title === 'function' ? s.title('write') : s.title));
  assert.ok(titles.includes('Your work stays yours'));
  assert.match(STEPS.at(-1).text('write'), /shortcuts overlay can show you this tour again/);
  // the setup is only mentioned when it really comes next, on a first visit
  assert.match(STEPS.at(-1).text('write', { setupNext: true }), /Next comes a short setup/);
  assert.doesNotMatch(STEPS.at(-1).text('write'), /setup/);
  // Settings is where text to speech or speech to text is turned on, by mode
  const set = STEPS.find((s) => s.title === 'Settings');
  assert.match(set.text('write'), /Text to speech/);
  assert.match(set.text('transcribe'), /Whisper/);
  assert.doesNotMatch(set.text('write'), /Whisper/);
  assert.match(set.text('transcribe'), /Search at the top finds any setting/);
  // what's said changes with the mode
  const tl = STEPS.find((s) => s.target === '#tl');
  assert.match(tl.text('transcribe'), /Holding H/);
  assert.match(tl.text('write'), /Enter makes a block/);
  // Record mode: takes, slots and zones, and nothing about moving blocks or drawing zones.
  assert.match(tl.text('record'), /Your takes show under them/);
  assert.match(tl.text('record'), /no-go zones show hatched: takes can’t go there/);
  assert.doesNotMatch(tl.text('record'), /Alt\+drag|drag across the empty lane/);
  const ind = STEPS.find((s) => s.target === '#ind');
  assert.match(ind.text('write'), /TTS turns text to speech off or on for this project/);
  assert.doesNotMatch(ind.text('transcribe'), /TTS/);
});

test('the tour covers sharing, comments, exports and what sharing sends', () => {
  const share = STEPS.find((s) => s.target === '#shareBtn');
  assert.equal(share.title, 'Working together');
  assert.match(share.text('write'), /link and a password/);
  // The side panels: only those each mode has. Transcribe mode has no comments.
  const rail = STEPS.find((s) => s.target === '#rail');
  assert.equal(rail.title, 'Side panels');
  assert.match(rail.text('write'), /^Comments and Bookmarks open/);
  assert.match(rail.text('transcribe'), /^Bookmarks opens from the icon at/);
  // AI help is only mentioned once it's on.
  assert.doesNotMatch(rail.text('write') + rail.text('transcribe'), /AI help/);
  assert.match(rail.text('write', { ai: true }), /^Comments, Bookmarks and AI help open/);
  assert.match(rail.text('transcribe', { ai: true }), /^Bookmarks and AI help open/);
  assert.match(rail.text('write'), /again to close it/);
  assert.match(rail.text('qc'), /^Comments opens/);
  assert.doesNotMatch(rail.text('qc'), /Bookmarks|AI help/);
  assert.doesNotMatch(rail.text('transcribe'), /Comments/);
  assert.equal(STEPS.indexOf(rail), STEPS.indexOf(share) + 1, 'right after Share');
  // Bookmarks are the writer's: their icon is hidden in QC, so the step is too.
  const marks = STEPS.find((s) => s.target === '#bookmarksBtn');
  assert.equal(marks.title, 'Bookmarks');
  assert.match(marks.text('write'), /flag on the ruler/);
  assert.match(marks.text('transcribe'), /Frazier/);
  assert.equal(STEPS.indexOf(marks), STEPS.indexOf(rail) + 1, 'the side panels in order, from the top');
  const out = STEPS.find((s) => s.title === 'Projects and exports');
  assert.equal(out.target, '#fileBtn');
  assert.match(out.text('write'), /^File has New, Open, Recents, Add a script, Fit to a new cut, Import no-go zones, Save, Export and Close\. Rest on an item to see what it does/);
  assert.match(out.text('qc'), /^File has Open, Recents, Save, Export and Close/);
  assert.match(out.text('write'), /Export \(.+\) opens a window/);
  assert.match(out.text('write'), /QC package for a reviewer, with or without Scribecue, a recording file for a narrator/);
  assert.doesNotMatch(out.text('transcribe'), /QC package|narrator/);
  assert.match(out.text('transcribe'), /SRT, WebVTT or Excel/);
  for (const mode of ['write', 'transcribe']) assert.match(out.text(mode), /DAW markers and a video with subtitles|DAW markers or a video with subtitles/);
  assert.match(out.text('record'), /^File has Open, Recents, Export and Close\. .*Import takes brings in what you recorded, from one WAV/);
  assert.doesNotMatch(out.text('record'), /New,|Save/);
  const takes = STEPS.find((s) => s.target === '#takesBtn');
  assert.equal(takes.only, 'record');
  assert.match(takes.text('record'), /^Takes \(.+\) has jobs for the takes you already have/);
  assert.match(takes.text('record'), /project in Google Drive, it can keep your takes there too/);
  const privacy = STEPS.find((s) => s.title === 'Your work stays yours').text('write');
  assert.match(privacy, /sharing/);
  assert.match(privacy, /encrypted on your computer/);
  assert.match(privacy, /Takes you record go to your own Google Drive only if you turn that on/);
  // Scripts can be shared now; video and audio never leave the computer.
  assert.doesNotMatch(privacy, /scripts are opened/);
  assert.match(privacy, /video and audio are opened straight from your computer, and only uploaded if you send one with a shared project or a recording file, encrypted first/);
});

test('the mode step says Record is for your own script, and a recording file for anyone else', () => {
  const modes = STEPS.find((s) => s.title === 'Choose your mode').text('write');
  assert.match(modes, /Record is for narrating your own script/);
  assert.match(modes, /another narrator gets a recording file instead/);
});

test('steps only show what is there to see', () => {
  const write = stepsFor('write'), transcribe = stepsFor('transcribe');
  assert.ok(write.some((s) => s.title === 'Settings') && transcribe.some((s) => s.title === 'Settings'));
  assert.ok(write.some((s) => s.title === 'What’s on'));
  // a part of the page that's hidden is skipped, while steps without one stay
  const without = stepsFor('write', (sel) => sel !== '#aiBtn');
  assert.ok(!without.some((s) => s.target === '#aiBtn'));
  assert.equal(without[0].title, 'Welcome to Scribecue');
});

test('the loop for each mode, in the keys the person uses, has a card of its own', () => {
  assert.ok(!STEPS.some((s) => typeof s.title === 'function'), 'the loop is no longer a tour step');
  const step = LOOP_STEP;
  assert.equal(step.title('write'), 'The writing loop');
  assert.equal(step.title('transcribe'), 'The transcribing loop');
  const keys = { play: 'Space', frameBack: '←', frameFwd: '→', createEdit: '↵', read: 'V', hold: 'H', loopBlock: 'L' };
  const w = loop('write', (id) => keys[id]);
  assert.match(w, /1\. Find a gap\. Space plays/);
  assert.match(w, /3\. Hear it\. V reads it/);
  const t = loop('transcribe', (id) => keys[id]);
  assert.match(t, /Hold H while the narrator speaks/);
  assert.match(t, /L loops its block/);
  assert.equal(step.title('record'), 'The recording loop');
  const r = loop('record', (id) => ({ ...keys, blockNext: '⌥⇧→' })[id]);
  assert.match(r, /1\. Record it\. Press Enter or R/);
  assert.match(r, /2\. Tidy it\. S trims the silence/);
  assert.match(r, /next block with ⌥⇧→/);
  assert.match(r, /Punch in: E puts the playhead at the end of the take/);
  assert.match(r, /Shift\+Enter or Shift\+R records from there/);
  assert.doesNotMatch(r, /Hold|narrator speaks/, 'not the transcribing loop');
  // a changed key shows in the loop
  assert.match(loop('transcribe', (id) => (id === 'hold' ? 'Y' : keys[id])), /Hold Y while/);
});


test('the QC loop explains fixed timings and commenting without editing instructions', () => {
  const text = loop('qc');
  assert.match(text, /timings stay fixed/);
  assert.match(text, /Comment/);
  assert.doesNotMatch(text, /Hold|Drag|Type the line/);
});
