// The script as an Excel workbook (.xlsx): one row per block, with its number, timecodes,
// text and notes. An .xlsx is a zip of XML files;
// stored without compression, which Excel, Numbers, LibreOffice and Google Sheets all read.

import { storeZip } from './zip.js';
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
const tidy = (s) => String(s || '').replace(/\r\n?/g, '\n').replace(/\n{2,}/g, '\n').trim();
export const scriptRows = (cues, fps = 25) =>
  cues.map((c, i) => [i + 1, fmtTC(c.start, fps), fmtTC(c.end, fps), tidy(c.text), tidy(c.notes)]);

// Text for XML: escaped, without the control characters XML can't hold.
const xml = (s) => String(s).replace(/[^\t\n\x20-퟿-�\u{10000}-\u{10FFFF}]/gu, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const COLS = 'ABCDE';
// Styles: 0 Excel's default, 1 a header (bold, ruled under), 2 a short cell, 3 wrapped text.
const STYLES = { header: 1, cell: 2, text: 3 };
// Column widths, in characters: narrow for the number and times, wide for the text.
const WIDTHS = [8, 13, 13, 70, 40];
function cell(ref, v, s) {
  if (typeof v === 'number') return `<c r="${ref}" s="${s}"><v>${v}</v></c>`;
  if (v === '') return `<c r="${ref}" s="${s}"/>`;
  return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
}
function row(r, values, style) {
  return `<row r="${r}">` +
    values.map((v, i) => cell(`${COLS[i]}${r}`, v, style(i))).join('') + '</row>';
}

export function sheetXml(rows, text = 'Description') {
  const body = [row(1, headers(text), () => STYLES.header),
    ...rows.map((values, i) => row(i + 2, values, (col) => (col >= 3 ? STYLES.text : STYLES.cell)))];
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
    `<dimension ref="A1:E${rows.length + 1}"/>` +
    // The header row stays in view while scrolling.
    '<sheetViews><sheetView tabSelected="1" workbookViewId="0">' +
    '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' +
    '<selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>' +
    '<sheetFormatPr defaultRowHeight="15"/>' +
    '<cols>' + WIDTHS.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>' +
    `<sheetData>${body.join('')}</sheetData>` +
    // Printed one page wide, as many pages down as it takes.
    '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>' +
    '<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
}

const STYLES_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font>' +
  '<font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts>' +
  '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
  '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' +
  '<border><left/><right/><top/><bottom style="thin"><color auto="1"/></bottom><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="bottom"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="top"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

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
export const workbookXml = (name) => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
  '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
  `<sheets><sheet name="${xml(name)}" sheetId="1" r:id="rId1"/></sheets>` +
  `<definedNames><definedName name="_xlnm.Print_Titles" localSheetId="0">'${xml(name)}'!$1:$1</definedName></definedNames></workbook>`;

// The workbook for cues (each { start, end, text, notes? }), as a Blob. text is the text
// column's header.
export async function toXlsx(cues, { fps = 25, lang = 'en', text = 'Description', date } = {}) {
  const files = { ...PARTS, 'xl/workbook.xml': workbookXml(sheetName(lang)),
    'xl/worksheets/sheet1.xml': sheetXml(scriptRows(cues, fps), text) };
  const zip = await storeZip(Object.entries(files).map(([name, text]) => ({ name, blob: new Blob([text]) })), { date });
  return new Blob([zip], { type: XLSX_TYPE });
}
