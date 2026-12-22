// The QC package window's other half: for a reviewer without Scribecue, a spreadsheet to write
// notes in and, if wanted, a video to go with it, with the readings in it and the timecode
// on the picture. app.js makes the files (makeQcNotes); this holds the choices.
import { burnHeights, burnHeight } from './ffcmd.js';
import { sizeText } from './sharedvideo.js';

const $ = (id) => document.getElementById(id);
const KEY = 'scribecue.qcNotes';
export const KINDS = ['scribecue', 'notes'];
const HEIGHTS = [0, 480, 720, 1080];

// What's kept from last time. media: the video itself goes to someone with Scribecue. video is null until it's chosen: then it depends on
// whether one can be made here.
export function cleanChoices(saved) {
  const o = saved && typeof saved === 'object' ? saved : {};
  return {
    kind: KINDS.includes(o.kind) ? o.kind : 'scribecue',
    media: typeof o.media === 'boolean' ? o.media : true,
    video: typeof o.video === 'boolean' ? o.video : null,
    timecode: typeof o.timecode === 'boolean' ? o.timecode : true,
    subs: typeof o.subs === 'boolean' ? o.subs : false,
    height: HEIGHTS.includes(o.height) ? o.height : 720,
  };
}
// The choices that count now. has: a video is open. ffmpeg: true, 'old' or false.
// browser: this browser can make the video. voices: every
// voice can be put in a file. tts: text to speech is on for this project. readings: chosen in
// this window, or null.
export function notesPlan(o, { has, ffmpeg, browser = false, voices, tts, readings = null, source = 0 }) {
  return {
    video: has && (o.video ?? (ffmpeg === true || browser)),
    readings: voices && (readings ?? tts),
    timecode: o.timecode, subs: o.subs, height: burnHeight(o.height, source),
  };
}
// What ffmpeg in Docker's status says about a reviewer's video.
export const reviewVideoFrom = (status) => (!status?.burn ? false : status.review ? true : 'old');

let h, choices, readings = null, ffmpeg = false, browser = false, running = false;
const load = () => { try { return cleanChoices(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return cleanChoices(); } };
function keep(change) {
  choices = { ...choices, ...change };
  try { localStorage.setItem(KEY, JSON.stringify(choices)); } catch { /* ignore */ }
  h.refresh();
}
export const forNotes = () => choices.kind === 'notes';
export const notesRunning = () => running;
const plan = () => { const s = h.state(); return { ...notesPlan(choices, { ...s, ffmpeg, browser, readings }), ...{ state: s } }; };
const press = (id, on) => $(id).setAttribute('aria-pressed', String(!!on));

// Paints the choices. Returns whether this kind sends text to a paid voice.
export function paintNotes(cloud) {
  const notes = forNotes(), p = plan(), { has, voices, source, extended } = p.state;
  press('qcForScribecue', !notes); press('qcForNotes', notes);
  $('qcPackagePart').hidden = notes; $('qcNotesPart').hidden = !notes;
  press('qcVideoOn', p.video); $('qcVideoOn').disabled = running || !has;
  $('qcVideoOpts').hidden = !p.video;
  press('qcVideoReadings', p.readings); $('qcVideoReadings').disabled = running || !voices;
  press('qcVideoTc', p.timecode); press('qcVideoSubs', p.subs);
  const fits = burnHeights(source);
  for (const b of $('qcVideoHeight').querySelectorAll('button')) {
    b.hidden = !fits.includes(+b.dataset.height); b.setAttribute('aria-pressed', String(+b.dataset.height === p.height));
  }
  $('qcVideoRes').hidden = fits.length < 2;
  for (const b of $('qcExportDlg').querySelectorAll('#qcForRow button, #qcVideoTc, #qcVideoSubs, #qcVideoHeight button')) b.disabled = running;
  $('qcVideoNote').textContent = !has ? 'Open the programme’s video to make a copy for them.'
    : !p.video ? 'Send them the video or the finished mix yourself.'
      : [!voices ? 'A voice in this project can’t be put in a file, so the video has the programme’s own sound.'
        : p.readings ? (extended ? 'It stops for extended blocks. The times in the spreadsheet match it.' : '')
          : 'Without the readings, it has the programme’s own sound.',
      ffmpeg === true ? 'ffmpeg in Docker makes it, which can take a while for a long film.'
        : browser ? 'This browser makes it, which can take a while for a long film. Keep this tab open until it’s done.'
        : ffmpeg === 'old' ? 'ffmpeg in Docker needs updating to make it: run docker compose up -d --build. Until then, you get what it needs and a command for ffmpeg of your own.'
          : 'This needs ffmpeg in Docker. Without it, you get what it needs and a command for ffmpeg of your own.'].filter(Boolean).join(' ');
  if (notes) {
    $('qcExportStart').disabled = running;
    $('qcExportCost').hidden = !(cloud && p.video && p.readings);
  }
  // For someone with Scribecue: the video as it is, so it matches to the frame.
  const { file } = p.state;
  press('qcMediaOn', packedVideo()); $('qcMediaOn').disabled = running || !file;
  $('qcMediaNote').textContent = !file ? 'Open the programme’s video to put it in the package.'
    : choices.media ? `${file.name}, ${sizeText(file.size)}. Turn it off if they have it already.` : 'Send them the matching video yourself.';
}
// The video that goes in a package for someone with Scribecue, or null.
export const packedVideo = () => (choices.media && h.state().file) || null;
// As the window opens. The voices' own switch follows the project each time.
export async function openNotes() {
  if (running) return;
  readings = null;
  $('qcNotesCmds').hidden = true;
  // ffmpeg first: it makes a smaller file for the same picture.
  const [status, can] = await Promise.all([h.ffmpeg(), h.browser()]);
  ffmpeg = reviewVideoFrom(status); browser = can;
  h.refresh();
}
export async function startNotes() {
  if (running) return;
  const { state, ...wanted } = plan();
  running = true;
  $('qcNotesCmds').hidden = true;
  $('qcExportStart').hidden = true; $('qcExportStop').hidden = false; $('qcExportProgress').hidden = false; $('qcExportProgress').value = 0;
  h.refresh();
  try {
    const cmd = await h.make({ ...wanted, ffmpeg: ffmpeg === true, browser: wanted.video && ffmpeg !== true && browser }, (f, text) => {
      if (f != null) $('qcExportProgress').value = f;
      $('qcExportStatus').textContent = text;
    });
    if (cmd) { $('qcNotesCmd').textContent = cmd; $('qcNotesCmds').hidden = false; }
  } finally {
    running = false;
    $('qcExportStart').hidden = false; $('qcExportStop').hidden = true; $('qcExportProgress').hidden = true;
    h.refresh();
  }
}
// hooks: refresh(), state(), ffmpeg(), browser(), make(wanted, show), stop(), copy(text)
export function initNotes(hooks) {
  h = hooks;
  choices = load();
  $('qcForScribecue').onclick = () => { if (h.idle()) { $('qcExportStatus').textContent = ''; keep({ kind: 'scribecue' }); } };
  $('qcForNotes').onclick = () => { if (h.idle()) { $('qcExportStatus').textContent = ''; keep({ kind: 'notes' }); } };
  $('qcMediaOn').onclick = () => { if (h.idle()) keep({ media: !choices.media }); };
  $('qcVideoOn').onclick = () => keep({ video: !plan().video });
  $('qcVideoReadings').onclick = () => { readings = !plan().readings; h.refresh(); };
  $('qcVideoTc').onclick = () => keep({ timecode: !choices.timecode });
  $('qcVideoSubs').onclick = () => keep({ subs: !choices.subs });
  $('qcVideoHeight').onclick = (e) => { const b = e.target.closest('button'); if (b) keep({ height: +b.dataset.height }); };
  $('qcNotesCmdCopy').onclick = () => h.copy($('qcNotesCmd').textContent);
}
