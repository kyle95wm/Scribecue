import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readZip } from '../app/js/zip.js';
import { tidy, toXlsx, toQcXlsx, qcRows, qcSheetXml, QC_HEADERS, QC_SPARE, QC_WHO, QC_CHANGES, sentCrc, scriptRows, sheetXml, headers, sheetName, scriptLanguage, XLSX_TYPE } from '../app/js/xlsx.js';

const cues = [
  { start: 1.5, end: 4, text: 'A door opens.\n\nSam walks in.', notes: 'Sign reads <EXIT> & "Way out"' },
  { start: 62.48, end: 65, text: 'Night.' },
];

test('each block is a row: number, SMPTE timecodes, script and notes', () => {
  assert.deepEqual(scriptRows(cues, 25), [
    [1, '00:00:01:12', '00:00:04:00', 'A door opens.\nSam walks in.', 'Sign reads <EXIT> & "Way out"'],
    [2, '00:01:02:12', '00:01:05:00', 'Night.', ''],
  ]);
  assert.equal(scriptRows(cues, 29.97)[1][1], '00:01:02;14', 'drop-frame at 29.97');
});

test('the headers use Scribecue’s words, with Transcript in Transcribe mode', () => {
  assert.deepEqual(headers(), ['Block', 'Start', 'End', 'Description', 'Notes']);
  assert.equal(headers('Transcript')[3], 'Transcript');
});

test('the sheet is named for the script’s language', () => {
  assert.equal(sheetName('fr'), 'Script – French');
  assert.equal(sheetName('en'), 'Script – English');
  assert.equal(sheetName('qqq'), 'Script', 'not a language');
  assert.equal(sheetName('not a code'), 'Script');
  assert.ok(sheetName('nds').length <= 31);
});

test('the language comes from the voice, or its id, or is English', () => {
  assert.equal(scriptLanguage({ lang: 'fr-CA' }, 'polly:Gabrielle'), 'fr');
  assert.equal(scriptLanguage(null, 'google:de-DE-Standard-A'), 'de');
  assert.equal(scriptLanguage(null, 'piper:es_ES-davefx-medium'), 'es');
  assert.equal(scriptLanguage(null, 'kokoro:ff_siwis'), 'fr');
  assert.equal(scriptLanguage(null, 'polly:Joanna'), 'en');
  assert.equal(scriptLanguage(null, ''), 'en');
});

test('text is escaped, and characters XML can’t hold are dropped', () => {
  const sheet = sheetXml([[1, '00:00:00:00', '00:00:01:00', 'Bell\u0007 rings', 'a < b & c']]);
  assert.match(sheet, /Bell rings/);
  assert.match(sheet, /a &lt; b &amp; c/);
  assert.match(sheet, /<c r="A2" s="2"><v>1<\/v><\/c>/, 'the number is a number');
  assert.match(sheet, /<c r="E1" s="1" t="inlineStr"><is><t xml:space="preserve">Notes<\/t>/);
  assert.match(sheet, /<c r="E2" s="3" t="inlineStr">/, 'notes wrap, like the text');
  assert.match(sheet, /state="frozen"/, 'the header row stays in view');
  assert.match(sheet, /<dimension ref="A1:E2"\/>/);
});

test('the workbook is a zip with the parts Excel needs', async () => {
  const blob = await toXlsx(cues, { fps: 25, lang: 'en', date: new Date(2026, 10, 17) });
  assert.equal(blob.type, XLSX_TYPE);
  const files = await readZip(blob);
  assert.deepEqual(files.map((f) => f.name).sort(),
    ['[Content_Types].xml', '_rels/.rels', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml']);
  const sheet = await files.find((f) => f.name === 'xl/worksheets/sheet1.xml').blob.text();
  assert.match(sheet, /Sign reads &lt;EXIT&gt; &amp; &quot;Way out&quot;/);
  assert.match(sheet, /<row r="3">/);
  const book = await files.find((f) => f.name === 'xl/workbook.xml').blob.text();
  assert.match(book, /<sheet name="Script – English"/);
  assert.match(book, /'Script – English'!\$1:\$1/, 'the header row prints on every page');
});

test('QC notes have the script filled in, with the rest left for the reviewer', () => {
  const rows = qcRows(cues, 25);
  assert.deepEqual(rows[0], [1, '00:00:01:12', '00:00:04:00', 'A door opens.\nSam walks in.', tidy(cues[0].notes), '', '', '', '']);
  assert.equal(rows.length, cues.length + QC_SPARE, 'with spare rows for notes not about a block');
  assert.ok(rows.every((r) => r.length === QC_HEADERS.length));
  assert.equal(rows.filter((r) => String(r[4]).includes('Way out')).length, 1, 'with the writer’s own notes on their block');
});

test('who a note is for is picked from a menu of every combination, and one for nobody shows', () => {
  const sheet = qcSheetXml(qcRows(cues, 25)), last = cues.length + QC_SPARE + 1;
  assert.equal(new Set(QC_WHO).size, 7);
  for (const w of ['writer', 'narrator', 'mixer']) assert.equal(QC_WHO.filter((x) => x.toLowerCase().includes(w)).length, 4, `searching for ${w} finds each of theirs`);
  assert.ok(QC_WHO.every((w) => !w.includes(',')), 'a comma would split a choice in two');
  assert.ok(QC_WHO.join(',').length <= 255, 'Excel’s limit for a menu');
  assert.ok(sheet.includes(`<autoFilter ref="A1:I${last}"/>`));
  assert.ok(sheet.includes(`sqref="F2:F${last}"><formula1>"Writer,Narrator,Mixer,`));
  assert.match(sheet, /LEN\(TRIM\(\$G2\)\)\+LEN\(TRIM\(\$H2\)\)&gt;0,LEN\(TRIM\(\$F2\)\)=0/);
  // Excel refuses a sheet with these out of order.
  const order = ['<sheetData>', '<autoFilter', '<conditionalFormatting', '<dataValidations', '<pageMargins', '<pageSetup'].map((t) => sheet.indexOf(t));
  assert.ok(order.every((n, i) => n > (order[i - 1] ?? 0)), String(order));
});

test('the QC notes workbook names its sheet and filter', async () => {
  const files = await readZip(await toQcXlsx(cues, { fps: 25, date: new Date(2026, 10, 17) }));
  const book = await files.find((f) => f.name === 'xl/workbook.xml').blob.text();
  assert.match(book, /<sheet name="QC notes"/);
  assert.match(book, /_FilterDatabase" localSheetId="0" hidden="1">'QC notes'!\$A\$1:\$I\$33</);
});

test('each block’s ID is in a hidden column, inside what sorting moves', () => {
  const rows = qcRows([{ ...cues[0], uid: 'block-one' }, { ...cues[1], uid: 'block-two' }], 25), sheet = qcSheetXml(rows);
  assert.deepEqual(rows.slice(0, 3).map((r) => r.at(-1)), [`block-one|1|1500|4000|1500|4000|0|${sentCrc(cues[0].text)}|${sentCrc(cues[0].notes)}`, `block-two|2|62480|65000|62480|65000|0|${sentCrc(cues[1].text)}|${sentCrc(cues[1].notes)}`, ''], 'spare rows have none');
  const shifted = qcRows([{ ...cues[1], uid: 'x', sent: { start: 60, end: 60.5, held: true } }], 25);
  assert.match(shifted[0].at(-1), /^x\|1\|60000\|60500\|62480\|65000\|1\|/, 'the project’s times, and those shown');
  assert.match(sheet, />Block ID\|1\|25\|2</, 'the header says the frame rate and how many');
  assert.match(sheet, /<col min="9" max="9" width="40" customWidth="1" hidden="1"\/>/);
  assert.equal(sheet.match(/hidden="1"/g).length, 1, 'only that column');
  assert.match(sheet, /<c r="I3"[^>]*><is><t[^>]*>block-two\|2\|/);
  assert.match(sheet, /<autoFilter ref="A1:I33"/);
  assert.match(sheet, /<c r="I2" s="2"/, 'without wrapping, which would make every row taller');
  assert.ok(!sheetXml(scriptRows(cues, 25)).includes('hidden='), 'Script as Excel is as before');
});

test('a change is picked from its own menu, and one with no words yet shows', () => {
  const sheet = qcSheetXml(qcRows(cues, 25));
  assert.deepEqual(QC_CHANGES, ['Reword', 'Remove', 'Add']);
  assert.match(sheet, /<dataValidations count="2">/);
  assert.equal(sheet.match(/<dataValidation /g).length, 2);
  assert.ok(sheet.includes('sqref="G2:G33"><formula1>"Reword,Remove,Add"</formula1>'));
  assert.ok(sheet.includes('OR(AND($G2=&quot;Reword&quot;,LEN(TRIM($H2))=0),AND($G2=&quot;Add&quot;,LEN(TRIM($D2))+LEN(TRIM($H2))=0))'), 'Remove needs no words, and an added block’s can be in either column');
  for (const [, prompt] of sheet.matchAll(/ prompt="([^"]*)"/g)) assert.ok(prompt.length <= 255, 'Excel’s limit');
  assert.deepEqual([...sheet.matchAll(/ priority="(\d)"/g)].map((m) => m[1]), ['1', '2', '3', '4']);
});

test('times typed in a QC sheet stay as they’re typed', async () => {
  const sheet = qcSheetXml(qcRows(cues, 25)), files = await readZip(await toQcXlsx(cues));
  assert.match(sheet, /<c r="B10" s="4"\/><c r="C10" s="4"\/><c r="D10" s="3"\/>/);
  const xfs = /<cellXfs count="5">(.*?)<\/cellXfs>/s.exec(await files.find((f) => f.name === 'xl/styles.xml').blob.text())[1].match(/<xf [^>]*>/g);
  assert.match(xfs[4], /numFmtId="49"/, 'the text format');
  assert.equal(xfs.length, 5);
});
