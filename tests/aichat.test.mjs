import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  readClock, readChatReply, scriptText, projectSize, askLabel, linkPieces, resolveEdits, CHAT_TOOLS, LOOK_STILLS,
} from '../app/js/aichat.js';
import { ollamaContext, withNotes, SYSTEM } from '../app/js/ai.js';

const block = (id, start, end, text) => ({ id, start, end, text });

test('times are read as the AI writes them', () => {
  assert.equal(readClock('01:02:03'), 3723);
  assert.equal(readClock('1:02:03.5'), 3723.5);
  assert.equal(readClock('12:30'), 750);
  assert.equal(readClock('00:00:04,250'), 4.25);
  assert.ok(Number.isNaN(readClock('12:75')));
  assert.ok(Number.isNaN(readClock('soon')));
});

test('a reply that only asks for more', () => {
  const r = readChatReply('[[script all]]\n[[look 00:12:30–00:12:45]]');
  assert.deepEqual(r.asks, [{ kind: 'script', from: 0, to: Infinity }, { kind: 'look', from: 750, to: 765 }]);
  assert.equal(r.text, '');
  assert.deepEqual(r.edits, []);
});

test('asks take dashes, "to" and times the wrong way round', () => {
  assert.deepEqual(readChatReply('[[script 00:10:00 - 00:20:00]]').asks, [{ kind: 'script', from: 600, to: 1200 }]);
  assert.deepEqual(readChatReply('[[ Look 1:00 to 0:30 ]]').asks, [{ kind: 'look', from: 30, to: 60 }]);
});

test('a look needs times; without them the line is left as words', () => {
  const r = readChatReply('[[look all]]');
  assert.deepEqual(r.asks, []);
  assert.equal(r.text, '[[look all]]');
});

test('edits are taken out of the words, the last for a block winning', () => {
  const r = readChatReply('Two blocks name her differently.\n\n[[edit #3]] Mara opens the door.\n[[edit 5]] "Mara sits."\n[[edit #3]] Mara pushes the door open.');
  assert.equal(r.text, 'Two blocks name her differently.');
  assert.deepEqual(r.edits, [{ n: 3, text: 'Mara pushes the door open.' }, { n: 5, text: 'Mara sits.' }]);
});

test('an edit with no words is left as it was', () => {
  assert.deepEqual(readChatReply('[[edit #2]]').edits, []);
});

test('the script for the AI: blocks and dialogue in time order', () => {
  const cues = [block('a', 1, 3, 'A door opens.'), block('b', 10, 12, ''), block('c', 30, 33, 'Rain.')];
  const lines = [{ start: 4, end: 6, text: 'Hello?\nAnyone?' }, { start: 40, end: 41, text: 'Later.' }];
  const s = scriptText(cues, lines, 0, 20, 10000, 14.6);
  assert.equal(s.blocks, 2);
  assert.equal(s.cut, null);
  const rows = s.text.split('\n');
  assert.match(rows[0], /^The script from 00:00:00\.000 to 00:00:20\.000: 2 blocks\. .* about 15 characters a second\.$/);
  assert.equal(rows[1], '#1 00:00:01.000–00:00:03.000 (2.0 s): A door opens.');
  assert.equal(rows[2], '    00:00:04.000 said: "Hello? / Anyone?"');
  assert.equal(rows[3], '#2 00:00:10.000–00:00:12.000 (2.0 s): (empty)');
  assert.equal(rows.length, 4);
});

test('numbers stay those of the whole script', () => {
  const cues = [block('a', 1, 3, 'One.'), block('b', 10, 12, 'Two.')];
  assert.match(scriptText(cues, [], 5, Infinity).text, /^#2 /m);
  assert.match(scriptText(cues, []).text, /^The whole script: 2 blocks/);
});

test('a long script is cut short, saying where', () => {
  const cues = Array.from({ length: 200 }, (_, i) => block(String(i), i * 5, i * 5 + 3, 'A fairly ordinary description of something on screen.'));
  const s = scriptText(cues, [], 0, Infinity, 2000);
  assert.ok(s.text.length < 2200);
  assert.ok(s.cut > 0);
  assert.match(s.text, /Cut short here, at \d\d:\d\d:\d\d\.\d{3}\. Ask for the script from there/);
});

test('the project size, and what the conversation shows for an ask', () => {
  assert.equal(projectSize([block('a', 0, 1, 'x')], 3600), 'The script has 1 block, and the video is 01:00:00.000 long.');
  assert.equal(projectSize([], 0), 'The script has 0 blocks.');
  assert.equal(askLabel({ kind: 'script', from: 0, to: Infinity }, 12), 'Sent the script, all of it (12 blocks)');
  assert.equal(askLabel({ kind: 'script', from: 60, to: Infinity }, 1, 90), 'Sent the script, from 00:01:00.000 (1 block, cut short at 00:01:30.000)');
  assert.equal(askLabel({ kind: 'look', from: 750, to: 765 }), `Sent ${LOOK_STILLS} stills, 00:12:30.000–00:12:45.000`);
});

test('times and block numbers in a reply become links', () => {
  const p = linkPieces('At 00:12:30 block #4 says "3.5 s" and 12:30 too; x#5 and 1:02:03.5 end.');
  assert.deepEqual(p.filter((x) => x.at != null).map((x) => [x.text, x.at]), [['00:12:30', 750], ['12:30', 750], ['1:02:03.5', 3723.5]]);
  assert.deepEqual(p.filter((x) => x.n != null).map((x) => x.n), [4]);
  assert.equal(p.map((x) => x.text).join(''), 'At 00:12:30 block #4 says "3.5 s" and 12:30 too; x#5 and 1:02:03.5 end.');
});

test('edits are matched to blocks as they are now', () => {
  const cues = [block('a', 0, 2, 'Old.'), block('b', 3, 5, 'Same.')];
  assert.deepEqual(resolveEdits([{ n: 1, text: 'New.' }, { n: 2, text: 'Same.' }, { n: 9, text: 'Gone.' }], cues), [
    { n: 1, text: 'New.', id: 'a', before: 'Old.', same: false },
    { n: 2, text: 'Same.', id: 'b', before: 'Same.', same: true },
    { n: 9, text: 'Gone.', missing: true },
  ]);
});

test('the chat instructions say how to ask and to edit, in the app’s terms', () => {
  assert.match(CHAT_TOOLS, /\[\[script all\]\]/);
  assert.match(CHAT_TOOLS, /\[\[look /);
  assert.match(CHAT_TOOLS, /\[\[edit #12\]\]/);
  assert.doesNotMatch(CHAT_TOOLS, /\bcue\b/i);
  assert.match(withNotes(`${SYSTEM}\n\n${CHAT_TOOLS}`, { notes: 'Mara: grey hair.' }), /\[\[edit #12\]\][\s\S]*Mara: grey hair\./);
});

test('Ollama gets more room for a chat that has the script', () => {
  assert.equal(ollamaContext('x'.repeat(3000), [{ role: 'user', text: 'hi', images: [{}, {}, {}] }]), 8192);
  const big = ollamaContext(SYSTEM, [{ role: 'user', text: 'x'.repeat(16000) }, { role: 'assistant', text: 'ok' }]);
  assert.ok(big > 8192 && big % 4096 === 0);
});
