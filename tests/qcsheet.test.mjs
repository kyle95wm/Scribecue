import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { readZip, crc32 } from '../app/js/zip.js';
import { toQcXlsx, toXlsx, qcRows } from '../app/js/xlsx.js';
import { readWorkbook, readReturned, sheetRows, timeBack, cellTime } from '../app/js/qcsheet.js';
import { timedScript } from '../app/js/extended.js';

const uid = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const blocks = [
  { uid: uid(1), start: 5, end: 8, text: 'A door opens.' },
  { uid: uid(2), start: 20, end: 22, text: 'She waits.\n\nThen she goes.' },
  { uid: uid(3), start: 40, end: 43, text: 'Night falls.' },
];
const HEADS = ['Block', 'Start', 'End', 'Description', 'Script notes', 'Who it’s for', 'Change', 'QC note'];
// The sheet as rows of cells, changed by edit(rows), the header being row 0.
const filled = (edit = () => {}, sent = blocks, fps = 25) => {
  const rows = [[...HEADS, `Block ID|1|${fps}|${sent.length}`], ...qcRows(sent, fps).map((r) => [...r])];
  edit(rows);
  return { sheets: [rows.map((cells, i) => ({ n: i + 1, cells }))], by: 'Ana' };
};
const read = (book, now = blocks, more = {}) => readReturned(book, { blocks: now, lengthOf: () => 2, fps: 25, ...more });
const put = (row, { start, end, desc, notes, who, change, note }) => { for (const [i, v] of [[1, start], [2, end], [3, desc], [4, notes], [5, who], [6, change], [7, note]]) if (v !== undefined) row[i] = v; };
const EMPTY = 4; // the first spare row

test('a sheet sent back untouched changes nothing', () => {
  assert.deepEqual(read(filled()), { items: [], comments: [], unclear: [], gone: [], done: 0, by: 'Ana' });
});

test('notes become comments that say who they’re for', () => {
  const r = read(filled((rows) => {
    put(rows[1], { who: 'Narrator', note: 'Too fast.' });
    put(rows[2], { who: 'Writer + narrator + mixer', note: 'Lovely.' });
    put(rows[3], { note: 'Hm.' });
    put(rows[EMPTY], { start: '00:00:30:00', who: 'Mixer', note: 'Music is loud.' });
  }));
  assert.deepEqual(r.comments, [
    { uid: uid(1), text: 'For the narrator: Too fast.' }, { uid: uid(2), text: 'For the writer, narrator and mixer: Lovely.' },
    { uid: uid(3), text: 'Hm.' }, { time: 30, text: 'For the mixer: Music is loud.' },
  ]);
  assert.equal(r.items.length, 0);
});

test('the writer’s notes come back only where they were typed over', () => {
  const noted = blocks.map((b, i) => ({ ...b, ...(i ? {} : { notes: 'Softly.\n\nNo rush' }) }));
  const same = read(filled(() => {}, noted), noted);
  assert.deepEqual([same.items, same.comments, same.unclear], [[], [], []]);
  // Changed here since they were sent: not the reviewer's doing.
  assert.deepEqual(read(filled(() => {}, noted), blocks).comments, []);
  const back = read(filled((rows) => { put(rows[1], { notes: 'Louder' }); put(rows[2], { notes: 'Slowly', who: 'Narrator' }); put(rows[EMPTY], { start: '00:00:30:00', notes: 'A gap here' }); }, noted), noted);
  assert.deepEqual(back.comments, [{ uid: uid(1), text: 'Script notes: Louder' }, { uid: uid(2), text: 'For the narrator: Script notes: Slowly' }, { time: 30, text: 'A gap here' }]);
  assert.deepEqual([back.items, back.unclear], [[], []]);
});

test('a sheet from before Script notes still reads', () => {
  const book = filled((rows) => {
    put(rows[1], { note: 'Too long', who: 'Writer' });
    for (const [i, r] of rows.entries()) { r.splice(4, 1); if (i && r.at(-1)) r[r.length - 1] = r.at(-1).split('|').slice(0, 8).join('|'); }
  });
  assert.equal(book.sheets[0][1].cells.length, 8);
  const back = read(book);
  assert.deepEqual(back.comments, [{ uid: uid(1), text: 'For the writer: Too long' }]);
  assert.deepEqual([back.items, back.unclear, back.gone], [[], [], []]);
});

test('Reword, Remove and Add wait for a choice', () => {
  const r = read(filled((rows) => {
    put(rows[1], { change: 'Reword', note: 'A door creaks open.' });
    put(rows[2], { change: 'Remove', who: 'Writer', note: 'We hear this.' });
    put(rows[EMPTY], { start: '00:00:30:00', change: 'Add', note: 'Rain falls.' });
  }));
  assert.deepEqual(r.items.map((i) => [i.start, i.theirs?.text ?? null, i.conflict]), [[5, 'A door creaks open.', false], [20, null, false], [30, 'Rain falls.', false]]);
  assert.equal(r.items[0].theirs.edited.by, 'Ana');
  assert.equal(r.items[1].note, 'We hear this.');
  assert.deepEqual([r.items[2].ours, r.items[2].theirs.end], [null, 32], 'as long as its reading');
  assert.match(r.items[2].uid, /^[0-9a-f-]{36}$/);
  assert.deepEqual(r.comments, [{ uid: uid(2), text: 'For the writer: We hear this.' }]);
});

test('an added block’s words can be under Description or QC note', () => {
  const add = (more) => read(filled((rows) => put(rows[EMPTY], { start: '00:00:30:00', ...more })));
  for (const more of [{ change: 'Add', note: 'Rain falls.' }, { change: 'Add', desc: 'Rain falls.' }, { desc: 'Rain falls.' }]) assert.equal(add(more).items[0].theirs.text, 'Rain falls.', JSON.stringify(more));
  const both = add({ change: 'Add', desc: 'Rain falls.', who: 'Writer', note: 'It’s only heard.' });
  assert.deepEqual([both.items[0].theirs.text, both.items[0].note], ['Rain falls.', 'It’s only heard.']);
  assert.deepEqual(both.comments, [{ time: 30, text: 'For the writer: It’s only heard.' }], 'then a note is a note');
});

test('words typed over the description count, and the note stays a note', () => {
  const r = read(filled((rows) => put(rows[1], { desc: 'A gate opens.', note: 'It’s a gate.' })));
  assert.equal(r.items[0].theirs.text, 'A gate opens.');
  assert.equal(r.comments[0].text, 'It’s a gate.');
  assert.equal(read(filled((rows) => put(rows[1], { desc: '' }))).items.length, 0, 'an emptied description asks for nothing');
});

test('sorting, and rows put in the middle, make no difference', () => {
  const r = read(filled((rows) => {
    put(rows[3], { change: 'Reword', note: 'Dusk falls.' });
    rows.splice(2, 0, ['', '00:00:12:00', '', '', '', '', 'Add', 'A cat passes.', '']);
    rows.splice(1, rows.length - 1, ...rows.slice(1).reverse());
  }));
  assert.deepEqual(r.items.map((i) => [i.uid === uid(3), i.start, i.theirs.text]), [[false, 12, 'A cat passes.'], [true, 40, 'Dusk falls.']]);
  assert.deepEqual(r.gone, []);
});

test('what isn’t clear is listed and kept, never guessed', () => {
  const r = read(filled((rows) => {
    put(rows[1], { change: 'Reword' });
    put(rows[2], { change: 'Delete' });
    put(rows[EMPTY], { change: 'Add', note: 'No time.' });
    put(rows[EMPTY + 1], { start: 'about a minute', change: 'Add', note: 'Vague.' });
    put(rows[EMPTY + 2], { start: '00:00:30:00', change: 'Add' });
    put(rows[EMPTY + 3], { note: 'Great work!' });
    rows.splice(3, 1);
  }));
  assert.equal(r.items.length, 0);
  assert.equal(r.unclear.length, 6);
  assert.equal(r.comments.length, 6, 'none is lost');
  assert.match(r.comments[2].text, /^Check row \d+ of the spreadsheet: a block to add, with no time\. No time\.$/);
  assert.deepEqual(r.gone, [3], 'a deleted row isn’t a removal');
});

test('a copied row is a new block once its time changes', () => {
  const copy = (more) => read(filled((rows) => { const c = [...rows[1]]; put(c, more); rows.splice(1, 0, c); }));
  const r = copy({ start: '00:00:12:00', change: 'Add', note: 'A cat passes.' });
  assert.deepEqual(r.items.map((i) => [i.ours, i.start, i.theirs.end, i.theirs.text]), [[null, 12, 14, 'A cat passes.']], 'the first of the two isn’t taken for the block');
  assert.equal(r.unclear.length, 0);
  assert.match(copy({ change: 'Add', note: 'Same place.' }).unclear[0].why, /copy of block 1’s row, at the same time/);
  assert.deepEqual(copy({ note: 'Which one?' }).comments, [{ uid: uid(1), text: 'Which one?' }], 'a note on either is on the block');
});

test('blocks changed or deleted here since are said so', () => {
  const now = [{ ...blocks[0], text: 'The door opens.' }, blocks[2]];
  const r = read(filled((rows) => { put(rows[1], { change: 'Reword', note: 'A door creaks.' }); put(rows[2], { change: 'Remove', note: 'Drop it.' }); }), now);
  assert.equal(r.items[0].conflict, true);
  assert.equal(r.items[0].ours.text, 'The door opens.');
  assert.equal(r.items.length, 1);
  assert.match(r.unclear[0].why, /block 2 is no longer in the script/);
  assert.equal(r.comments[0].time, 20);
});

test('changes already made aren’t asked for again', () => {
  const now = [{ ...blocks[0], text: 'A door creaks.' }, blocks[1], { uid: uid(7), start: 30, end: 32, text: 'Rain falls.' }, blocks[2]];
  const r = read(filled((rows) => { put(rows[1], { change: 'Reword', note: 'A door creaks.' }); put(rows[EMPTY], { start: '00:00:30:00', change: 'Add', note: 'Rain falls.' }); }), now);
  assert.deepEqual([r.items.length, r.done], [0, 2]);
});

test('new times move a block, and running into another is said', () => {
  const r = read(filled((rows) => put(rows[1], { start: '00:00:19:00', end: '00:00:21:00' })));
  assert.deepEqual([r.items[0].theirs.start, r.items[0].theirs.end], [19, 21]);
  assert.match(r.items[0].warn, /^Overlaps block 2/);
  assert.deepEqual(read(filled((rows) => put(rows[1], { start: '00:00:06:00' }))).items[0].theirs.end, 9, 'a new start alone moves it whole');
  const gone = read(filled((rows) => { put(rows[1], { start: '00:00:19:00', end: '00:00:21:00' }); put(rows[2], { change: 'Remove' }); }));
  assert.equal(gone.items[0].warn, undefined, 'unless that one is to go');
  assert.match(read(filled((rows) => put(rows[1], { end: '00:00:09:00' })), blocks, { follows: () => true }).unclear[0].why, /ends where its reading does/);
});

test('times in a video that stops are put back into the programme’s', () => {
  const cues = [blocks[0], { ...blocks[1], end: 20.5, extended: true }, blocks[2]];
  const shown = timedScript(cues, false, () => 4, true).map((c, i) => ({ ...c, sent: { start: cues[i].start, end: cues[i].end, held: i === 1 } }));
  assert.equal(shown[2].start, 44);
  const r = read(filled((rows) => {
    put(rows[EMPTY], { start: '00:00:34:00', change: 'Add', note: 'After the stop.' });
    put(rows[EMPTY + 1], { start: '00:00:22:00', note: 'During it.' });
    put(rows[EMPTY + 2], { start: '00:00:12:00', note: 'Before it.' });
    put(rows[3], { change: 'Reword', note: 'Dusk.' });
  }, shown), cues);
  assert.deepEqual(r.items.map((i) => i.start), [30, 40]);
  assert.deepEqual(r.items[1].theirs.end, 43, 'its own time is untouched');
  assert.deepEqual(r.comments.map((c) => c.time), [20, 12]);
  assert.equal(timeBack([])(5), 5);
});

test('times Excel turned into a time of day are used only when they’re certain', () => {
  assert.equal(cellTime('00:01:02:12', 25), 62.48);
  assert.equal(cellTime(83 / 86400, 25), 83);
  assert.ok(Number.isNaN(cellTime(42 / 1440, 25)), '0:42 could be 42 seconds or 42 minutes');
  assert.ok(Number.isNaN(cellTime(12, 25)));
  assert.ok(Number.isNaN(cellTime('', 25)));
});

test('the times are read at the frame rate they were written in', () => {
  const r = read(filled((rows) => put(rows[EMPTY], { start: '00:01:00;02', note: 'Here.' }), blocks, 29.97));
  assert.ok(Math.abs(r.comments[0].time - 60.06) < 0.01, String(r.comments[0].time));
});

test('other spreadsheets are refused, saying why', async () => {
  assert.throws(() => read({ sheets: [[{ n: 1, cells: ['Name'] }]] }), /isn’t a spreadsheet of QC notes/);
  assert.throws(() => read(filled((rows) => rows.forEach((r) => { r[8] = ''; }))), /hidden Block ID column is missing/);
  assert.throws(() => read(filled(), [{ ...blocks[0], uid: uid(9) }]), /None of its blocks are in this project/);
  await assert.rejects(readWorkbook(new Blob(['not a zip'])), /isn’t an Excel spreadsheet/);
  assert.throws(() => read({ sheets: [[]] }));
  const script = await readWorkbook(await toXlsx(blocks));
  assert.throws(() => read(script), /isn’t a spreadsheet of QC notes/);
});

test('our own file reads back', async () => {
  const book = await readWorkbook(await toQcXlsx(blocks, { fps: 25 }));
  assert.deepEqual(read(book), { items: [], comments: [], unclear: [], gone: [], done: 0, by: '' });
});

// As Excel saves it: compressed, with the text kept apart from the cells.
function packed(files) {
  const parts = [], dir = [];
  let at = 0;
  for (const [name, s] of Object.entries(files)) {
    const raw = Buffer.from(s), data = deflateRawSync(raw), n = Buffer.from(name), head = Buffer.alloc(30), c = Buffer.alloc(46);
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(8, 8); head.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(crc32(raw), 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    parts.push(head, n, data); dir.push(c, n); at += 30 + n.length + data.length;
  }
  const size = dir.reduce((k, b) => k + b.length, 0), end = Buffer.alloc(22), k = Object.keys(files).length;
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(k, 8); end.writeUInt16LE(k, 10); end.writeUInt32LE(size, 12); end.writeUInt32LE(at, 16);
  return new Blob([...parts, ...dir, end]);
}
test('a file saved by Excel is read: compressed, with shared strings', async () => {
  const file = packed({
    'xl/sharedStrings.xml': '<sst><si><t>Start</t></si><si><r><rPr><b/></rPr><t>Ca</t></r><r><t xml:space="preserve">f&#233; &amp; </t></r><rPh sb="0" eb="1"><t>no</t></rPh></si><si/></sst>',
    'xl/worksheets/sheet1.xml': '<x:worksheet xmlns:x="a"><x:sheetData><x:row r="2"><x:c r="A2" t="s"><x:v>0</x:v></x:c><x:c r="C2" s="1" t="s"><x:v>1</x:v></x:c><x:c r="D2"/><x:c r="E2"><x:v>0.5</x:v></x:c><x:c r="F2" t="str"><x:f>A1</x:f><x:v>a_x000D_b</x:v></x:c></x:row><x:row r="9"/></x:sheetData></x:worksheet>',
    'docProps/core.xml': '<cp:coreProperties><cp:lastModifiedBy>Ana &amp; Bo</cp:lastModifiedBy></cp:coreProperties>',
  });
  const book = await readWorkbook(file);
  assert.equal(book.by, 'Ana & Bo');
  assert.deepEqual(book.sheets[0].map((r) => r.n), [2, 9]);
  assert.deepEqual([...book.sheets[0][0].cells], ['Start', undefined, 'Café & ', '', 0.5, 'a\rb']);
  assert.deepEqual(await readZip(file), [], 'other packages still leave compressed files out');
  assert.equal(await readZip(packed({ a: 'x'.repeat(100000), b: 'x'.repeat(100000) }), { inflate: 150000 }).then((f) => f.length), 1, 'no more is unpacked than allowed');
  assert.deepEqual(sheetRows('<row><c><v>1</v></c><c t="inlineStr"><is><t>two</t></is></c></row>')[0].cells, [1, 'two']);
});
