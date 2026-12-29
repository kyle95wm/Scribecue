// A QC package as one zip, with all a reviewer needs: the package or spreadsheet, the video,
// and how to review with them. Big files stay on disk: each is read and written a piece at a
// time, so a long film never has to fit in memory.
import { storeZip, readZip } from './zip.js';
import { REVIEW_EXT } from './qc.js';
import { REVIEW_TRACKS } from './ffcmd.js';
import { picker, videoType } from './pickers.js';

export const HOW_TO = 'How to review.txt';
export const zipName = (base) => `${base} QC package.zip`;

// What the reviewer reads first. video: its file's name, or '' if it isn't in the zip.
// original: the video has the programme's own sound as a second track.
export function howTo({ kind, main, video, edits = false, timecode = false, original = false }) {
  const about = [`${main}: ${kind === 'notes' ? 'the script. Each row is a block, one piece of description' : 'the script and its readings, to open in Scribecue'}.`,
    video ? `${video}: the programme to watch.` : 'The video isn\'t in here. The writer sends it separately.'];
  const steps = kind === 'notes' ? [
    'Take the files out of the zip first. On Windows, right-click it and choose Extract All. On a Mac, double-click it.',
    `Watch the video beside the spreadsheet.${timecode ? ' The time on the picture matches Start and End.' : ''}`,
    'To write a note, find the block\'s row. Pick who should act on it under "Who it\'s for", then write it under "QC note".',
    'To change the script, pick one under "Change":\n   Reword: write the whole new description under "QC note".\n   Remove: say why under "QC note". Don\'t delete the row.\n   Add: use an empty row at the end. Type its time under "Start", as in 00:12:30:00, and its words under "Description".',
    'For anything else, use an empty row at the end, with its time under "Start".',
    'Look for orange cells. Each needs someone picked, or its new words.',
    'Save it as an Excel file (.xlsx) and send only the spreadsheet back.',
  ] : [
    'Open Scribecue in Chrome or Edge.',
    `Choose File, then Open, and pick this zip. You don't need to unzip it.${video ? ' The video opens too.' : ' Then open the video.'}`,
    'Play the programme. To leave a note on a block, click it, then Comment. For any other time, open Comments at the right edge.',
    edits ? 'You can also correct the blocks\' words, times and voices.' : 'The words and times can\'t be changed in this package. Put what should change in a comment.',
    `Save with Ctrl+S (Cmd+S on a Mac). It saves a ${REVIEW_EXT} file.`,
    `Send only that ${REVIEW_EXT} file back.`,
  ];
  const extra = kind === 'notes' ? [...(original ? [`The video has two sound tracks: "${REVIEW_TRACKS[0]}" and "${REVIEW_TRACKS[1]}". Switch to the second to hear the programme alone, such as to check if a description covers someone talking.\n  In VLC: choose Audio, then Audio Track.\n  In QuickTime Player: choose View, then Languages, then the second one. It doesn\'t show their names.\n  Not every player can switch. VLC is free: https://www.videolan.org`] : []),
    'Don\'t delete or move columns, or rename the headings. One column is hidden. Leave it.', 'If the picture stops while a description is read, that\'s meant to happen.']
    : ['Scribecue is free: https://scribecue.kyleadvoice.ca'];
  return ['HOW TO REVIEW', '', 'In this zip', ...about.map((s) => `- ${s}`), '', 'What to do', ...steps.map((s, i) => `${i + 1}. ${s}`), '', 'Good to know', ...extra.map((s) => `- ${s}`), ''].join('\r\n').replace(/(?<!\r)\n/g, '\r\n');
}

// Where to save it, asked while the click still counts. null: this browser downloads it.
export async function askZip(name) {
  if (!window.showSaveFilePicker) return null;
  try { return await picker('qcZip', { suggestedName: name }); } catch (e) {
    if (e.name === 'AbortError') throw e;
    return null;
  }
}
// The writer's hold on a file can outlast it for a moment, so this tries a few times.
export async function removeHalfMade(handle) {
  for (let i = 0; i < 10 && handle?.remove; i++) {
    try { return void await handle.remove(); } catch (e) {
      if (e.name === 'NotFoundError') return;
      await new Promise((r) => setTimeout(r, 200));
    }
  }
}
// files: [{ name, blob }]. progress(0 to 1) may throw, to stop. Resolves to the file's name.
// Without a handle it's a download, which goes on after this.
export async function saveZip(files, { name, handle, progress = () => {} }) {
  const zip = await storeZip(files, { progress: (done, total) => progress((handle ? 0.5 : 1) * done / (total || 1)) });
  if (!handle) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(zip); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), DOWNLOAD_TIME);
    return name;
  }
  const w = await handle.createWritable(), piece = 4 << 20;
  try {
    for (let at = 0; at < zip.size; at += piece) {
      await w.write(zip.slice(at, at + piece));
      progress(0.5 + 0.5 * Math.min(1, (at + piece) / zip.size));
    }
    await w.close();
  } catch (e) { await w.abort().catch(() => {}); throw e; }
  return handle.name || name;
}
// How long a download may need the files it's made from.
export const DOWNLOAD_TIME = 10 * 60e3;

// A file in the browser's disk storage for the video while the package is made. Each holds a
// lock, so one left by a closed tab can be told from one in use, and goes the next time.
const TEMP = 'qc-package-';
export async function tempFile() {
  const root = await navigator.storage.getDirectory(), name = TEMP + crypto.randomUUID();
  try {
    const held = new Set((await navigator.locks.query()).held.map((l) => l.name));
    for await (const n of root.keys()) if (n.startsWith(TEMP) && !held.has(n)) await root.removeEntry(n).catch(() => {});
  } catch { /* they can go another time */ }
  let free;
  await new Promise((ok, no) => navigator.locks.request(name, () => { ok(); return new Promise((r) => { free = r; }); }).catch(no));
  const handle = await root.getFileHandle(name, { create: true });
  return { handle, file: () => handle.getFile(), clean: async () => { await removeHalfMade({ remove: () => root.removeEntry(name) }); free(); } };
}

const MOST = 512 << 20; // the most that compressed files may unpack to
const base = (n) => n.split('/').pop();
// The files in a zip, without a Mac's own extras. null if it isn't a zip.
export async function zipFiles(file) {
  const files = await readZip(file, { inflate: MOST });
  return files && files.filter(({ name }) => !/(^|\/)(__MACOSX\/|\.)/.test(name) && !name.endsWith('/'))
    .map(({ name, blob }) => new File([blob], base(name), { type: videoType(name) }));
}
// What a QC package's zip has in it: { review, sheets, video }, or null for another zip.
export function qcIn(files) {
  const review = (files || []).find((f) => f.name.toLowerCase().endsWith(REVIEW_EXT)) || null;
  const sheets = (files || []).filter((f) => /\.xlsx$/i.test(f.name) && !f.name.startsWith('~$'));
  if (!review && !sheets.length) return null;
  return { review, sheets, video: files.find((f) => f !== review && !sheets.includes(f) && !/\.txt$/i.test(f.name)) || null };
}
// The package or spreadsheet inside a zip, or the file itself when it isn't one.
export async function outOfZip(file) {
  if (!/\.zip$/i.test(file.name)) return file;
  const found = qcIn(await zipFiles(file));
  if (!found) throw new Error(`${file.name} has no QC package or spreadsheet in it`);
  if (!found.review && found.sheets.length > 1) throw new Error(`${file.name} has more than one spreadsheet. Unzip it, then open them one at a time`);
  return found.review || found.sheets[0];
}
