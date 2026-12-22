import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIONS, RESERVED, RECORD, REC_LOCKED, clash, owners, comboOf, bindings, lookup, assign, unassign, resetAction, ownerOf, exportKeys, importKeys, keyLabels, comboText } from '../app/js/keymap.js';

test('the defaults are the Frazier layout, with no key doing two things in one mode', () => {
  const seen = new Map();
  for (const { id, keys } of ACTIONS) {
    for (const k of keys) {
      for (const other of seen.get(k) || []) assert.ok(!clash(id, other), `${k} is on both ${other} and ${id}`);
      assert.ok(!RESERVED[k], `${k} on ${id} is reserved`);
      seen.set(k, [...(seen.get(k) || []), id]);
    }
  }
  const m = lookup();
  assert.equal(m.get('Space'), 'play');
  assert.equal(m.get('Alt+Shift+ArrowLeft'), 'blockBack');
  assert.equal(m.get('KeyH'), 'hold');
});

test('Shift+C turns the text over the video on and off, in every mode', () => {
  assert.equal(lookup().get('Shift+KeyC'), 'videoTextToggle');
  assert.equal(lookup({}, 'record').get('Shift+KeyC'), 'videoTextToggle');
});

test('a key press becomes a combo, and Ctrl/Cmd combinations are left alone', () => {
  assert.equal(comboOf({ code: 'ArrowLeft', altKey: true, shiftKey: true }), 'Alt+Shift+ArrowLeft');
  assert.equal(comboOf({ code: 'KeyN' }), 'KeyN');
  assert.equal(comboOf({ code: 'KeyS', metaKey: true }), null);
  assert.equal(comboOf({ code: 'ShiftLeft', shiftKey: true }), null);
  assert.equal(comboOf({ code: '' }), null);
});

test('giving a key to an action takes it from the one that had it', () => {
  let { changes, movedFrom } = assign({}, 'split', 'KeyN');
  assert.equal(movedFrom, 'newBlock');
  assert.deepEqual(bindings(changes).split, ['KeyX', 'KeyN']);
  assert.deepEqual(bindings(changes).newBlock, []);
  assert.equal(ownerOf(changes, 'KeyN'), 'split');
  changes = unassign(changes, 'split', 'KeyX');
  assert.deepEqual(bindings(changes).split, ['KeyN']);
  changes = resetAction(changes, 'split');
  assert.deepEqual(bindings(changes).split, ['KeyX']);
  // only changes are kept
  assert.deepEqual(Object.keys(changes), ['newBlock']);
  assert.deepEqual(assign({}, 'play', 'Escape').refused, RESERVED.Escape);
  assert.deepEqual(assign({}, 'play', 'Space').changes, {}); // already its own
});

test('Record mode keys share keys only with actions locked in Record mode', () => {
  const rec = lookup({}, 'record'), other = lookup();
  assert.equal(rec.get('KeyS'), 'recTrim');
  assert.equal(other.get('KeyS'), 'setEnd');
  assert.equal(rec.get('Enter'), 'recToggle');
  assert.equal(rec.get('Shift+KeyR'), 'recPunch');
  assert.equal(rec.get('KeyX'), 'split'); // still splits a take
  assert.equal(rec.get('Space'), 'play');
  assert.equal(rec.get('KeyQ'), 'startBack'); // locked: pressing it says so
  for (const id of RECORD) assert.ok(![...other.values()].includes(id), `${id} works outside Record mode`);
  assert.ok(!clash('recTrim', 'setEnd'));
  assert.ok(clash('recTrim', 'play'));
  assert.ok(clash('recTrim', 'split'));
  assert.ok(clash('play', 'setEnd'));
  assert.deepEqual(bindings().recDiscard, []); // Esc does it, and can't be changed
});

test('giving a Record mode key takes it only from actions that work in Record mode', () => {
  // Q only adjusts a start, which is locked in Record mode, so nothing moves.
  let { changes, moved } = assign({}, 'recZoom', 'KeyQ');
  assert.deepEqual(moved, []);
  assert.equal(ownerOf(changes, 'KeyQ', 'record'), 'recZoom');
  assert.equal(ownerOf(changes, 'KeyQ'), 'startBack');
  ({ changes, moved } = assign({}, 'recPickup', 'KeyV'));
  assert.deepEqual(moved, ['read']);
  // An action that works everywhere takes a key from both kinds.
  assert.deepEqual(owners({}, 'play', 'KeyS').sort(), ['recTrim', 'setEnd']);
  ({ changes, moved } = assign({}, 'play', 'KeyS'));
  assert.deepEqual(moved.sort(), ['recTrim', 'setEnd']);
  assert.deepEqual(bindings(changes).recTrim, []);
  assert.equal(lookup(changes, 'record').get('KeyS'), 'play');
  ({ changes } = assign({}, 'recDiscard', 'KeyW'));
  assert.equal(lookup(changes, 'record').get('KeyW'), 'recDiscard');
  assert.equal(lookup(changes).get('KeyW'), 'startFwd');
  // D finds gaps in Record mode too, so it moves.
  assert.deepEqual(assign({}, 'recDiscard', 'KeyD').moved, ['gapNext']);
});

test('shortcuts go out to a file and come back', () => {
  const { changes } = assign({}, 'split', 'Alt+KeyS');
  const file = JSON.parse(JSON.stringify(exportKeys(changes)));
  assert.equal(file.scribecue, 'shortcuts');
  assert.deepEqual(file.keys.split, ['KeyX', 'Alt+KeyS']);
  assert.deepEqual(importKeys(file).changes, changes);
  assert.throws(() => importKeys({ keys: {} }), /isn’t a Scribecue shortcuts file/);
  assert.throws(() => importKeys({ scribecue: 'shortcuts', version: 9, keys: {} }), /newer version/);
});

test('a shared file with mistakes is read as far as it can be', () => {
  const { changes, skipped } = importKeys({ scribecue: 'shortcuts', version: 1, keys: {
    play: ['KeyP'], split: ['Escape', 'KeyP', 'not a key', 'KeyY'], nonsense: ['KeyZ'],
  } });
  const b = bindings(changes);
  assert.deepEqual(b.play, ['KeyP']);
  assert.deepEqual(b.split, ['KeyY']); // reserved, already used and malformed keys dropped
  assert.ok(skipped.includes('nonsense'));
  assert.ok(skipped.includes('split: Escape'));
  // an action the file didn't mention keeps its defaults
  assert.deepEqual(b.newBlock, ['KeyN']);
});

test('keys are shown for each platform', () => {
  assert.deepEqual(keyLabels('Alt+Shift+ArrowLeft'), ['⌥', '⇧', '←']);
  assert.deepEqual(keyLabels('Alt+Shift+ArrowLeft', false), ['Alt', 'Shift', '←']);
  assert.equal(comboText('Shift+KeyV'), '⇧V');
  assert.equal(comboText('Shift+KeyV', false), 'Shift+V');
  assert.equal(comboText('Alt+Digit0'), '⌥0');
  assert.equal(comboText('Backslash'), '\\');
  assert.equal(comboText('BracketLeft'), '[');
  assert.equal(comboText('Escape'), 'Esc');
});

test('every action with a key has something to run', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8');
  const table = (name) => {
    const start = src.indexOf(`const ${name} = {`);
    return src.slice(start, src.indexOf('\n};', start));
  };
  const run = table('RUN') + table('REC_RUN');
  const missing = ACTIONS.filter(({ id }) => !new RegExp(`\\n\\s*${id}:`).test(run)).map((a) => a.id);
  assert.deepEqual(missing, []);
});

test('Alt+Enter marks a no-go zone, apart from Enter, and is locked in Record mode', () => {
  const keys = lookup();
  assert.equal(keys.get('Alt+Enter'), 'zoneMark');
  assert.equal(keys.get('Enter'), 'createEdit');
  assert.ok(REC_LOCKED.has('zoneMark'));
});

test('Record mode gives Alt+Shift+M, N and T to the takes, which the locked script leaves free', () => {
  const rec = lookup({}, 'record'), other = lookup();
  for (const [combo, inRec, out] of [['Alt+Shift+KeyM', 'takesMenu', 'addScript'], ['Alt+Shift+KeyN', 'importTakes', 'importZones'], ['Alt+Shift+KeyT', 'ownTiming', 'transcribeBlock'], ['Alt+Shift+KeyH', 'checkWords', 'sttPanel']]) {
    assert.equal(rec.get(combo), inRec);
    assert.equal(other.get(combo), out);
  }
});

test('Shift+[ and ] change a block’s speed by 1%, and are locked in Record mode', () => {
  assert.equal(lookup().get('Shift+BracketLeft'), 'speedDown1');
  assert.equal(lookup().get('Shift+BracketRight'), 'speedUp1');
  assert.ok(REC_LOCKED.has('speedDown1') && REC_LOCKED.has('speedUp1'));
});

test('a key someone chose keeps its job when a new default uses it too', () => {
  assert.equal(lookup({ play: ['Shift+BracketRight'] }).get('Shift+BracketRight'), 'play');
  assert.equal(lookup({ play: ['Shift+BracketRight'] }, 'record').get('Shift+BracketRight'), 'play');
});
