// What each file picker offers, in one place, so scripts/picker-check.mjs can ask Chrome
// whether it accepts them. Chrome refuses some types outright, such as an extension longer
// than 16 characters or with a hyphen, and then the picker never opens: 0.77.0's Open did.
import { PROJECT_EXT } from './project.js';
import { REVIEW_EXT } from './qc.js';
import { RECORDING_EXT } from './recording.js';
import { SESSION_EXT } from './session.js';

const VIDEO = { 'video/*': ['.mp4', '.m4v', '.mov', '.mkv', '.webm'], 'audio/*': ['.wav', '.mp3', '.m4a', '.aac', '.flac', '.ogg', '.opus'] };

export const PICKERS = {
  // Open: a project, a script, a video or audio file, or several at once.
  open: { kind: 'open', multiple: true, types: [{ description: 'Scribecue project, script, video or audio', accept: {
    'application/json': [PROJECT_EXT, REVIEW_EXT, RECORDING_EXT], 'application/zip': [SESSION_EXT, '.zip'], 'text/plain': ['.srt', '.vtt', '.txt', '.adc'],
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'], ...VIDEO,
  } }] },
  video: { kind: 'open', types: [{ description: 'Video or audio', accept: VIDEO }] },
  subtitles: { kind: 'open', types: [{ description: 'Subtitles', accept: { 'text/plain': ['.srt', '.vtt'] } }] },
  project: { kind: 'save', types: [{ description: 'Scribecue project', accept: { 'application/json': [PROJECT_EXT, REVIEW_EXT] } }] },
  authorProject: { kind: 'save', types: [{ description: 'Scribecue project', accept: { 'application/json': [PROJECT_EXT] } }] },
  qcPackage: { kind: 'save', types: [{ description: 'QC package', accept: { 'application/octet-stream': [REVIEW_EXT] } }] },
  qcZip: { kind: 'save', id: 'scribecue-qc', types: [{ description: 'QC package', accept: { 'application/zip': ['.zip'] } }] },
  session: { kind: 'save', id: 'scribecue-session', types: [{ description: 'Scribecue recording session', accept: { 'application/zip': [SESSION_EXT] } }] },
  // A copy of the video with the full mix in it (muxplan.js). videoOut(ext) gives its type.
  videoOut: { kind: 'save', id: 'scribecue-video', types: [{ description: 'Video', accept: { 'video/mp4': ['.mp4'] } }] },
  folder: { kind: 'folder', id: 'scribecue-session', mode: 'readwrite', startIn: 'documents' },
};

const VIDEO_TYPES = { mp4: 'video/mp4', m4v: 'video/x-m4v', mov: 'video/quicktime', mkv: 'video/x-matroska', webm: 'video/webm' };
// A video's type from its name, or '' for anything else.
export const videoType = (name) => VIDEO_TYPES[name.split('.').pop().toLowerCase()] || '';
// The save picker's type for a video of this extension.
export const videoOut = (ext) => [{ description: 'Video', accept: { [VIDEO_TYPES[ext] || 'video/mp4']: [`.${ext}`] } }];

const FN = { open: 'showOpenFilePicker', save: 'showSaveFilePicker', folder: 'showDirectoryPicker' };

// Opens the picker named, with any extra options, such as suggestedName.
export function picker(name, extra = {}) {
  const { kind, ...opts } = PICKERS[name];
  return window[FN[kind]]({ ...opts, ...extra });
}

// Whether a picker failed because Chrome refused its options, rather than being cancelled
// or blocked. Chrome checks them before it uses up the click, so a plain file input can
// still open in its place.
export const refused = (e) => e?.name === 'TypeError';
