// A reviewer's filled-in spreadsheet (xlsx.js, toQcXlsx), read back: its notes as comments, and
// its changes for Pending review. Nothing is guessed: what isn't clear is listed, and kept as
// a comment to look at. Excel, Numbers, LibreOffice and Google Sheets each save it their own
// way, so columns are found by their headers and text wherever each keeps it.
import { readZip } from './zip.js';
import { fmtTC, parseTC } from './formats.js';
import { tidy, sentCrc, QC_CHANGES } from './xlsx.js';
import { newIdentity } from './project.js';

const PART = 64 << 20; // the most a part may unpack to: a whole film's script is under 1 MB
const text = (s) => s.replace(/<[^>]*>/g, '')
  .replace(/&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi, (m, hex, dec, name) => {
    if (name) return { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'' }[name.toLowerCase()];
    const n = hex ? parseInt(hex, 16) : +dec;
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
  })
  .replace(/_x([0-9A-F]{4})_/g, (m, hex) => String.fromCharCode(parseInt(hex, 16))); // Excel's own escapes
// The text runs of a cell or shared string, without the reading aids some languages have.
const runs = (s) => [...s.replace(/<(?:\w+:)?rPh\b.*?<\/(?:\w+:)?rPh>/gs, '').matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>(.*?)<\/(?:\w+:)?t>/gs)].map((m) => text(m[1])).join('');
const column = (ref) => [...ref].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

// A sheet's rows, as [{ n, cells }], n being its number in Excel and cells text or numbers.
export function sheetRows(xml, shared = []) {
  const out = [];
  let n = 0;
  for (const [, attrs, body = ''] of xml.matchAll(/<(?:\w+:)?row\b([^>]*?)(?:\/>|>(.*?)<\/(?:\w+:)?row>)/gs)) {
    n = +(/\br="(\d+)"/.exec(attrs)?.[1] ?? n + 1);
    const cells = [];
    let at = -1;
    for (const [, a, inner = ''] of body.matchAll(/<(?:\w+:)?c\b([^>]*?)(?:\/>|>(.*?)<\/(?:\w+:)?c>)/gs)) {
      const ref = /\br="([A-Z]+)\d+"/.exec(a)?.[1], type = /\bt="(\w+)"/.exec(a)?.[1];
      at = ref ? column(ref) : at + 1;
      if (at > 200) continue;
      const v = /<(?:\w+:)?v(?:\s[^>]*)?>(.*?)<\/(?:\w+:)?v>/s.exec(inner)?.[1];
      cells[at] = type === 'inlineStr' ? runs(inner) : v == null ? '' : type === 's' ? shared[+v] ?? '' : type === 'str' || type === 'b' || type === 'e' ? text(v) : Number(v);
    }
    out.push({ n, cells });
  }
  return out;
}
// The rows of each sheet in the workbook, and who saved it last, if it says.
export async function readWorkbook(file) {
  const parts = await readZip(file, { inflate: PART });
  const get = async (name) => (await parts?.find((p) => p.name === name)?.blob.text()) ?? '';
  const sheets = parts?.filter((p) => /^xl\/worksheets\/[^/]+\.xml$/.test(p.name)) ?? [];
  if (!sheets.length) throw new Error('This isn’t an Excel spreadsheet (.xlsx)');
  const shared = [...(await get('xl/sharedStrings.xml')).matchAll(/<(?:\w+:)?si\b[^>]*?(?:\/>|>(.*?)<\/(?:\w+:)?si>)/gs)].map((m) => runs(m[1] ?? ''));
  const by = /<(?:\w+:)?lastModifiedBy>(.*?)<\//s.exec(await get('docProps/core.xml'))?.[1];
  const out = [];
  for (const s of sheets) out.push(sheetRows(await s.blob.text(), shared));
  return { sheets: out, by: by ? text(by).trim() : '' };
}

const plain = (v) => String(v ?? '').toLowerCase().replace(/[’']/g, '').trim();
const HEAD = { start: 'start', end: 'end', desc: 'description', notes: 'script notes', who: 'who its for', change: 'change', note: 'qc note' };
// Where the headers are: { at, cols, fps, count }, or null.
function findHeader(rows) {
  for (let at = 0; at < Math.min(rows.length, 15); at++) {
    const cells = rows[at].cells.map(plain), id = cells.findIndex((c) => c === 'block id' || c.startsWith('block id|'));
    const cols = Object.fromEntries(Object.entries(HEAD).map(([k, name]) => [k, cells.indexOf(name)]));
    if (cols.note < 0 || cols.start < 0 || cols.desc < 0) continue;
    const [, , fps, count] = id < 0 ? [] : cells[id].split('|');
    return { at, cols: { ...cols, id }, fps: +fps, count: +count };
  }
  return null;
}
// A row's hidden cell: { uid, n, start, end, shownStart, shownEnd, held, crc, notesCrc }, times in
// seconds. Sheets from 0.160.0 have no notes.
function readSent(v) {
  const m = /^([0-9a-f-]{36})\|(\d+)\|(\d+)\|(\d+)\|(\d+)\|(\d+)\|([01])\|([0-9a-f]{1,8})(?:\|([0-9a-f]{1,8}))?$/.exec(String(v ?? '').trim());
  if (!m) return null;
  const [start, end, shownStart, shownEnd] = m.slice(3, 7).map((ms) => ms / 1000);
  return { uid: m[1], n: +m[2], start, end, shownStart, shownEnd, held: m[7] === '1', crc: m[8], notesCrc: m[9] ?? null };
}
// From the reviewer's times to the programme's: their video may stop for extended blocks.
export function timeBack(sent) {
  const list = [...sent].sort((a, b) => a.shownStart - b.shownStart);
  return (t) => {
    let last = null;
    for (const s of list) { if (s.shownStart > t + 0.0005) break; last = s; }
    if (!last) return t;
    if (last.held) return last.start + Math.max(0, t - last.shownEnd);
    return last.start + t - last.shownStart;
  };
}
// A time typed in a cell, in seconds, or NaN. Excel keeps one it took for a time of day as
// part of a day: with no seconds, 0:42 might be 42 seconds or 42 minutes, so it's not used.
export function cellTime(v, fps) {
  if (typeof v !== 'number') return String(v ?? '').trim() ? parseTC(v, fps) : NaN;
  if (!(v > 0 && v < 1)) return NaN;
  const secs = Math.round(v * 86400 * 1000) / 1000;
  return Math.abs(secs % 60) < 0.001 ? NaN : secs;
}
const forWho = (who) => {
  const list = who.toLowerCase().split(/\s*\+\s*/).filter(Boolean);
  return list.length ? `For the ${list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0]}: ` : '';
};
const near = (a, b) => Math.abs(a - b) < 0.0015;

// What a filled-in sheet asks for. blocks: the script now. lengthOf(text): how long it reads.
// follows(block): whether its end is where its reading's is, so it can't be set.
// Gives items for Pending review; comments, [{ uid } or { time }, text]; unclear, [{ row, why,
// words }], each also among the comments unless it has nothing to keep; gone, the numbers of
// blocks whose rows were deleted; and done, how many changes the script has already.
export function readReturned({ sheets, by = '' }, { blocks, lengthOf, follows = () => false, fps: current = 25 }) {
  let rows = null, head = null;
  for (const s of sheets) { head = findHeader(s); if (head) { rows = s.slice(head.at + 1); break; } }
  if (!head) throw new Error('This isn’t a spreadsheet of QC notes from Scribecue');
  const { cols } = head, fps = head.fps > 0 ? head.fps : current;
  const list = rows.map(({ n, cells }) => {
    const get = (k) => (cols[k] < 0 ? '' : cells[cols[k]] ?? '');
    const words = (k) => tidy(String(get(k)));
    const sent = readSent(get('id')), typed = words('notes');
    // The writer's notes come back only where they've been typed over, or written in a new row.
    const notes = typed && (!sent || (sent.notesCrc != null && sentCrc(typed) !== sent.notesCrc)) ? typed : '';
    return { row: n, sent, notes, start: get('start'), end: get('end'), desc: words('desc'), who: words('who'), change: words('change'), note: words('note') };
  });
  if (!list.some((r) => r.sent)) throw new Error('This spreadsheet doesn’t say which block each row is. Its hidden Block ID column is missing, or it was made before Scribecue kept one. Make a new one to send');
  const ours = new Map(blocks.map((b) => [b.uid, b]));
  if (!list.some((r) => r.sent && ours.has(r.sent.uid))) throw new Error('None of its blocks are in this project. Open the project it was made from, then try again');

  // A row copied to make a new one has the same ID as the first. Whichever still says what was
  // sent is the block's own.
  const own = new Map();
  const asSent = (r) => (sentCrc(r.desc) === r.sent.crc && String(r.start).trim() === fmtTC(r.sent.shownStart, fps) ? 2 : 0) + (plain(r.change) === 'add' ? 0 : 1);
  for (const r of list) if (r.sent && (!own.has(r.sent.uid) || asSent(r) > asSent(own.get(r.sent.uid)))) own.set(r.sent.uid, r);
  const back = timeBack([...own.values()].map((r) => r.sent));

  const items = [], comments = [], unclear = [];
  let done = 0;
  const say = (where, r, words) => comments.push({ ...where, text: forWho(r.who) + words });
  const puzzle = (r, why, words, where) => {
    unclear.push({ row: r.row, why, words });
    comments.push({ ...where, text: `Check row ${r.row} of the spreadsheet: ${why}.${words ? ` ${forWho(r.who)}${words}` : ''}` });
  };
  const add = (r, words, note, sent) => {
    const typed = cellTime(r.start, fps), at = back(typed), where = Number.isFinite(at) ? { time: at } : { time: 0 };
    if (!words) return puzzle(r, 'a block to add, with no words', note, where);
    if (!Number.isFinite(typed)) return puzzle(r, String(r.start).trim() ? `a block to add, but its time isn’t clear (${typeof r.start === 'number' ? 'Excel changed it' : r.start})` : 'a block to add, with no time', words, where);
    if (sent && fmtTC(typed, fps) === fmtTC(sent.shownStart, fps)) return puzzle(r, `a copy of block ${sent.n}’s row, at the same time`, words, where);
    if (blocks.some((b) => Math.abs(b.start - at) < 0.5 && tidy(b.text) === words)) { done++; return; }
    // A copied row's end belongs to the block it came from.
    const typedEnd = sent && String(r.end).trim() === fmtTC(sent.shownEnd, fps) ? NaN : cellTime(r.end, fps), end = back(typedEnd);
    const theirs = { start: at, end: end > at ? end : at + Math.max(0.5, lengthOf(words)), text: words };
    items.push({ kind: 'block', uid: newIdentity(), conflict: false, start: at, ours: null, theirs, note });
    if (note) say({ time: at }, r, note);
  };
  for (const r of list) {
    const { sent } = r, change = QC_CHANGES.find((c) => plain(c) === plain(r.change)) || '';
    if (!sent) {
      if (!r.desc && !r.note && !r.change) { r.note = r.notes; r.notes = ''; } // written in the wrong column
      const blank = !r.desc && !r.note && !r.change;
      if (blank) continue;
      const typed = cellTime(r.start, fps), where = { time: Number.isFinite(typed) ? back(typed) : 0 };
      if (r.notes) say(where, r, `Script notes: ${r.notes}`);
      if (change === 'Add' || (!change && r.desc)) add(r, r.desc || r.note, r.desc ? r.note : '');
      else if (change) puzzle(r, `${change} on a row that isn’t a block`, r.note || r.desc, where);
      else if (Number.isFinite(typed)) say(where, r, r.note);
      else puzzle(r, typeof r.start === 'string' && r.start.trim() ? `a note whose time isn’t clear (${r.start.trim()})` : 'a note with no clear time', r.note, where);
      continue;
    }
    if (own.get(sent.uid) !== r) {
      if (r.notes) say({ time: Number.isFinite(cellTime(r.start, fps)) ? back(cellTime(r.start, fps)) : sent.start }, r, `Script notes: ${r.notes}`);
      if (change === 'Add') { const typedOver = sentCrc(r.desc) !== sent.crc; add(r, typedOver ? r.desc : r.note, typedOver ? r.note : '', sent); }
      else if (r.note || change) puzzle(r, `a copy of block ${sent.n}’s row`, r.note, { uid: ours.has(sent.uid) ? sent.uid : undefined, time: sent.start });
      continue;
    }
    if (r.notes) say(ours.has(sent.uid) ? { uid: sent.uid } : { time: sent.start }, r, `Script notes: ${r.notes}`);
    const b = ours.get(sent.uid), over = sentCrc(r.desc) !== sent.crc && !!r.desc;
    const moved = String(r.start).trim() !== fmtTC(sent.shownStart, fps), ended = !sent.held && String(r.end).trim() !== fmtTC(sent.shownEnd, fps);
    if (!b) {
      if (r.note || change || over || moved || ended) puzzle(r, `block ${sent.n} is no longer in the script`, [change && `${change}.`, over && r.desc, r.note].filter(Boolean).join(' '), { time: sent.start });
      continue;
    }
    const here = { uid: b.uid }, { comments: kept, ...body } = b;
    const editedHere = sentCrc(tidy(b.text)) !== sent.crc, movedHere = !near(b.start, sent.start);
    if (change === 'Remove') {
      items.push({ kind: 'block', uid: b.uid, conflict: editedHere || movedHere, start: b.start, ours: body, theirs: null, note: r.note });
      if (r.note) say(here, r, r.note);
      continue;
    }
    if (change === 'Add') { puzzle(r, `Add on block ${sent.n}’s own row`, [over && r.desc, r.note].filter(Boolean).join(' '), here); continue; }
    // Words typed over the description count, with or without Reword picked.
    const words = over ? r.desc : change === 'Reword' ? r.note : '', note = over || change !== 'Reword' ? r.note : '';
    if (r.change && !change) puzzle(r, `“${r.change}” isn’t a change Scribecue knows`, '', here);
    if (change === 'Reword' && !words) puzzle(r, `Reword on block ${sent.n}, with no new words`, '', here);
    if (note) say(here, r, note);
    const theirs = { ...body };
    if (words) theirs.text = words;
    if (ended && !moved && follows(b)) puzzle(r, `block ${sent.n} ends where its reading does, so its end can’t be changed to ${r.end}`, '', here);
    else if (moved || ended) {
      const s = moved ? back(cellTime(r.start, fps)) : b.start, e = ended ? back(cellTime(r.end, fps)) : s + b.end - b.start; // moved whole
      if (Number.isFinite(s) && Number.isFinite(e) && s >= 0 && e > s) { theirs.start = s; theirs.end = sent.held ? s + b.end - b.start : e; }
      else puzzle(r, `block ${sent.n}’s new time isn’t clear`, `${r.start} – ${r.end}`, here);
    }
    const reworded = tidy(theirs.text) !== tidy(b.text), retimed = !near(theirs.start, b.start) || !near(theirs.end, b.end);
    if (!reworded && !retimed) { if (words) done++; continue; }
    items.push({ kind: 'block', uid: b.uid, conflict: (reworded && editedHere) || (retimed && movedHere), start: Math.min(b.start, theirs.start), ours: body, theirs, note });
  }
  // A new or moved block that runs into another, unless that one is on its way out.
  const leaving = new Set(items.filter((i) => !i.theirs).map((i) => i.uid)), number = new Map(blocks.map((b, i) => [b.uid, i + 1]));
  for (const i of items) {
    if (!i.theirs || (i.ours && near(i.ours.start, i.theirs.start) && near(i.ours.end, i.theirs.end))) continue;
    const hit = blocks.find((b) => b.uid !== i.uid && !leaving.has(b.uid) && b.start < i.theirs.end - 0.0005 && b.end > i.theirs.start + 0.0005);
    if (hit) i.warn = `Overlaps block ${number.get(hit.uid)}. Change its times, or that block after`;
  }
  if (by) for (const i of items) if (i.theirs) i.theirs.edited = { by };
  const seen = new Set([...own.values()].map((r) => r.sent.n)), gone = [];
  for (let n = 1; n <= head.count; n++) if (!seen.has(n)) gone.push(n);
  return { items: items.sort((a, b) => a.start - b.start), comments, unclear, gone, done, by };
}
