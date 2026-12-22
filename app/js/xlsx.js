// The script as an Excel workbook (.xlsx): one row per block, with its number, timecodes,
// text and notes. An .xlsx is a zip of XML files;
// stored without compression, which Excel, Numbers, LibreOffice and Google Sheets all read.

import { storeZip, crc32 } from './zip.js';
import { fmtTC } from './formats.js';

// The language code for the sheet's name, such as 'en' or 'fr', from a voice's language
// ('en-US', 'fr_CA'), or failing that from its id ('google:fr-CA-Standard-A',
// 'piper:de_DE-thorsten-medium', 'kokoro:ef_dora'). English when neither says.
const KOKORO = { a: 'en', b: 'en', e: 'es', f: 'fr', h: 'hi', i: 'it', j: 'ja', p: 'pt', z: 'zh' };
export function scriptLanguage(voice, id = '') {
  const lang = String(voice?.lang || '').toLowerCase().split(/[-_]/)[0];
  if (/^[a-z]{2,3}$/.test(lang)) return lang;
  const [kind, name = ''] = String(id).split(/:(.*)/);
  if (kind === 'kokoro') return KOKORO[name[0]] || 'en';
  const m = (kind === 'google' || kind === 'piper') && name.match(/^([a-z]{2,3})[-_][A-Za-z]{2}\b/);
  return m ? m[1] : 'en';
}

// The header row. The text is a description, or in Transcribe mode a transcript.
export const headers = (text = 'Description') => ['Block', 'Start', 'End', text, 'Notes'];

// The sheet's name, with the script's language: "Script – French". At most 31 characters,
// without the characters Excel doesn't allow in a sheet's name.
export function sheetName(lang = 'en') {
  let name = '';
  try { name = new Intl.DisplayNames(['en'], { type: 'language' }).of(lang) || ''; } catch { /* not a language code */ }
  const s = name && name.toLowerCase() !== lang ? `Script – ${name}` : 'Script';
  return s.replace(/[\\/?*:[\]']/g, '').slice(0, 31);
}

// The rows under the headers: [number, in, out, script, note] for each block, with times as
// SMPTE timecode at fps.
export const tidy = (s) => String(s || '').replace(/\r\n?/g, '\n').replace(/\n{2,}/g, '\n').trim();
export const scriptRows = (cues, fps = 25) =>
  cues.map((c, i) => [i + 1, fmtTC(c.start, fps), fmtTC(c.end, fps), tidy(c.text), tidy(c.notes)]);

// Text for XML: escaped, without the control characters XML can't hold.
const legal = (s) => String(s).replace(/[^\t\n\x20-퟿-�\u{10000}-\u{10FFFF}]/gu, '');
const xml = (s) => legal(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const COLS = 'ABCDEFGHI';
// Styles: 0 Excel's default, 1 a header (bold, ruled under), 2 a short cell, 3 wrapped text,
// 4 a time to type in, kept as text so Excel doesn't make a time of day of it.
const STYLES = { header: 1, cell: 2, text: 3, time: 4 };
// Column widths, in characters: narrow for the number and times, wide for the text.
const WIDTHS = [8, 13, 13, 55, 30];
function cell(ref, v, s) {
  if (typeof v === 'number') return `<c r="${ref}" s="${s}"><v>${v}</v></c>`;
  if (v === '') return `<c r="${ref}" s="${s}"/>`;
  return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
}
function row(r, values, style) {
  return `<row r="${r}">` +
    values.map((v, i) => cell(`${COLS[i]}${r}`, v, style(i))).join('') + '</row>';
}

// A sheet with its header row in view, printed one page wide. after: what Excel wants
// between the rows and the page's margins, such as a filter.
function worksheet(widths, body, after = '', hidden = -1) {
  const last = COLS[widths.length - 1];
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
    `<dimension ref="A1:${last}${body.length}"/>` +
    // The header row stays in view while scrolling.
    '<sheetViews><sheetView tabSelected="1" workbookViewId="0">' +
    '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' +
    '<selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>' +
    '<sheetFormatPr defaultRowHeight="21"/>' +
    '<cols>' + widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"${i === hidden ? ' hidden="1"' : ''}/>`).join('') + '</cols>' +
    `<sheetData>${body.join('')}</sheetData>${after}` +
    // Printed one page wide, as many pages down as it takes.
    '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>' +
    '<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
}

export const sheetXml = (rows, text = 'Description') => worksheet(WIDTHS, [row(1, headers(text), () => STYLES.header),
  ...rows.map((values, i) => row(i + 2, values, (col) => (col >= 3 ? STYLES.text : STYLES.cell)))]);

// ---------------------------------------------------------------- QC notes
// The script for a reviewer to write notes against, in a spreadsheet: a row for each block with
// the writer's own notes on it,
// who the note is for, picked from a menu, and the note. Spare rows at the end are for notes
// that aren't about a block, such as a description that's missing.
export const QC_SHEET = 'QC notes';
export const QC_SPARE = 30;
export const QC_HEADERS = ['Block', 'Start', 'End', 'Description', 'Script notes', 'Who it’s for', 'Change', 'QC note', 'Block ID'];
// The last column is hidden: which block each row is, whatever its number becomes later. It's
// in the filter's range, so sorting by another column keeps each ID on its own row.
// The menu. Excel splits it at commas, so none has one. Searching the filter for "narrator"
// finds each that names them.
export const QC_WHO = ['Writer', 'Narrator', 'Mixer', 'Writer + narrator', 'Writer + mixer', 'Narrator + mixer', 'Writer + narrator + mixer'];
// What a note asks for, when it's more than a comment. New words for a block go in the note,
// so its description stays as it was sent. An added block's can go in either.
export const QC_CHANGES = ['Reword', 'Remove', 'Add'];
const QC_WIDTHS = [9, 15, 15, 55, 32, 30, 14, 52, 40];
// A check of a block's words, or its notes, as they were sent, to tell when they've been typed over.
export const sentCrc = (text) => crc32(new TextEncoder().encode(tidy(legal(text)))).toString(16);
// What a row's hidden cell holds, for reading the sheet back (qcsheet.js): the block's ID and
// number, its times in the project and as shown in ms, whether the video stops for it, and the
// checks of its words and its notes. sent: the block's own { start, end }, and held, when those shown differ.
const ms = (t) => Math.round(t * 1000);
const idCell = (c, n, { start, end, held = false } = c.sent || c) =>
  [c.uid, n, ms(start), ms(end), ms(c.start), ms(c.end), held ? 1 : 0, sentCrc(c.text), sentCrc(c.notes)].join('|');
export const qcRows = (cues, fps = 25) => [
  ...scriptRows(cues, fps).map((r, i) => [...r, '', '', '', cues[i].uid ? idCell(cues[i], i + 1) : '']),
  ...Array.from({ length: QC_SPARE }, () => QC_HEADERS.map(() => '')),
];
// The hidden column's header also says the frame rate the times are in, and how many blocks
// were sent, so a deleted row can be told. That column doesn't wrap, or every row would be as
// tall as it needs.
export function qcSheetXml(rows, fps = 25) {
  const last = rows.length + 1, who = `F2:F${last}`, change = `G2:G${last}`;
  const rule = (priority, dxf, formula) => `<cfRule type="expression" dxfId="${dxf}" priority="${priority}"><formula>${xml(formula)}</formula></cfRule>`;
  const heads = [...QC_HEADERS.slice(0, -1), `${QC_HEADERS.at(-1)}|1|${fps}|${rows.filter((r) => r.at(-1)).length}`];
  return worksheet(QC_WIDTHS, [row(1, heads, () => STYLES.header),
    ...rows.map((values, i) => row(i + 2, values, (col) => (col === QC_HEADERS.length - 1 ? STYLES.cell : col >= 3 ? STYLES.text : col ? STYLES.time : STYLES.cell)))],
  `<autoFilter ref="A1:I${last}"/>` +
    // Blue once picked. Orange while there's a note or a change with nobody to send it to, or
    // new words are still to be written.
    `<conditionalFormatting sqref="${who}">${rule(1, 0, 'LEN(TRIM($F2))>0')}${rule(2, 1, 'AND(LEN(TRIM($G2))+LEN(TRIM($H2))>0,LEN(TRIM($F2))=0)')}</conditionalFormatting>` +
    `<conditionalFormatting sqref="${change}">${rule(3, 1, 'OR(AND($G2="Reword",LEN(TRIM($H2))=0),AND($G2="Add",LEN(TRIM($D2))+LEN(TRIM($H2))=0))')}${rule(4, 0, 'LEN(TRIM($G2))>0')}</conditionalFormatting>` +
    `<dataValidations count="2"><dataValidation type="list" errorStyle="warning" allowBlank="1" showInputMessage="1" showErrorMessage="1" errorTitle="Not on the list" error="Pick from the list, so this note shows when someone looks for theirs. Keep what you typed?" promptTitle="Who it’s for" prompt="Click the arrow and pick who should act on this note." sqref="${who}"><formula1>"${xml(QC_WHO.join(','))}"</formula1></dataValidation>` +
    `<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="1" errorTitle="Not on the list" error="Pick Reword, Remove or Add, or leave it empty for an ordinary note." promptTitle="Change" prompt="Only if the block should change. Reword: write the new words under QC note. Add: use an empty row at the end, with its time under Start and its words under Description or QC note." sqref="${change}"><formula1>"${xml(QC_CHANGES.join(','))}"</formula1></dataValidation></dataValidations>`, QC_HEADERS.length - 1);
}

const STYLES_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<fonts count="2"><font><sz val="16"/><name val="Calibri"/><family val="2"/></font>' +
  '<font><b/><sz val="16"/><name val="Calibri"/><family val="2"/></font></fonts>' +
  '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
  '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' +
  '<border><left/><right/><top/><bottom style="thin"><color auto="1"/></bottom><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="bottom"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="top"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '<xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left" vertical="top"/></xf></cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
  // For QC notes: who one is for, and one with nobody picked.
  '<dxfs count="2"><dxf><font><b/></font><fill><patternFill><bgColor rgb="FFCFE5FF"/></patternFill></fill></dxf>' +
  '<dxf><fill><patternFill><bgColor rgb="FFFFD9A8"/></patternFill></fill></dxf></dxfs></styleSheet>';

const PARTS = {
  '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
  '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
  'xl/_rels/workbook.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
  'xl/styles.xml': STYLES_XML,
};

export const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// The workbook, naming its one sheet. The header row is printed at the top of every page.
// filter: the cells with filter arrows, if any. Excel keeps them under a name of its own.
export const workbookXml = (name, filter = '') => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
  '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
  `<sheets><sheet name="${xml(name)}" sheetId="1" r:id="rId1"/></sheets>` +
  '<definedNames>' + (filter ? `<definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${xml(name)}'!${filter}</definedName>` : '') +
  `<definedName name="_xlnm.Print_Titles" localSheetId="0">'${xml(name)}'!$1:$1</definedName></definedNames></workbook>`;

async function workbook(book, sheet, date) {
  const files = { ...PARTS, 'xl/workbook.xml': book, 'xl/worksheets/sheet1.xml': sheet };
  const zip = await storeZip(Object.entries(files).map(([name, text]) => ({ name, blob: new Blob([text]) })), { date });
  return new Blob([zip], { type: XLSX_TYPE });
}

// The workbook for cues (each { start, end, text, notes? }), as a Blob. text is the text
// column's header.
export const toXlsx = (cues, { fps = 25, lang = 'en', text = 'Description', date } = {}) =>
  workbook(workbookXml(sheetName(lang)), sheetXml(scriptRows(cues, fps), text), date);

// The same for a reviewer's notes.
export function toQcXlsx(cues, { fps = 25, date } = {}) {
  const rows = qcRows(cues, fps);
  return workbook(workbookXml(QC_SHEET, `$A$1:$I$${rows.length + 1}`), qcSheetXml(rows, fps), date);
}
