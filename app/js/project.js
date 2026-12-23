import { cleanEvery } from './saywords.js';
import { cleanComments } from './comments.js';
import { cleanBookmarks } from './bookmarks.js';
import { cleanZones } from './nogo.js';
import { cleanEdited } from './edits.js';
import { GRACES, readDrive, readSentVideo, cleanFix } from './recording.js';
import { cleanScenes } from './aiscript.js';
import { cleanCharacters } from './characters.js';
import { cleanLaneEdits } from './dialogue.js';
import { cleanProjectVideo, cleanVideoCopy } from './projectvideo.js';

// Scribecue project files (.scribecue): a whole piece of work in one JSON file, so you
// can keep several projects and pick up where you left off. SRT and VTT exports are for
// handing scripts off; a project also keeps block speeds, "sounds like" words and auto ends, the mode and its
// settings, where you were, and which video it belongs to.

export const PROJECT_EXT = '.scribecue';
export const PROJECT_FORMAT = 1;

// The name of a project not yet saved or opened from a file.
export const UNTITLED = 'untitled.srt';
// The project's name without its file's extension, for titles and file names. One never
// saved takes a shared project's name, then the video's; '' when it has neither.
export function projectTitle(subName, sharedTitle = '', videoName = '') {
  if (subName && subName !== UNTITLED) return subName.replace(/\.[^.]+$/, '');
  return sharedTitle || (videoName || '').replace(/\.[^.]+$/, '');
}
// The name in the header: the file's, a shared project's, or Untitled.
export const shownName = (subName, sharedTitle = '') => (subName && subName !== UNTITLED ? subName : sharedTitle || 'Untitled');

// Persistent identities are separate from the editor's temporary numeric ids.
export const validIdentity = (id) => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id);
export const newIdentity = () => crypto.randomUUID();

// Checkpoint payloads are immutable JSON strings. Keeping them opaque here avoids
// parsing every old script during autosave. The comparison worker verifies their hashes.
export const HISTORY_LIMIT = 4, HISTORY_CHARS = 1024 * 1024;
export const validRevision = (id) => typeof id === 'string' && /^[a-f0-9]{64}$/.test(id);
export function cleanReviewHistory(value) {
  if (value == null) return null;
  if (value.version !== 1 || !Array.isArray(value.checkpoints) || !value.checkpoints.length || value.checkpoints.length > HISTORY_LIMIT) {
    throw new Error('This QC package has unsupported revision history');
  }
  let size = 0; const seen = new Set();
  const checkpoints = value.checkpoints.map((c) => {
    if (!c || !validRevision(c.id) || seen.has(c.id) || typeof c.snapshot !== 'string' ||
      !Array.isArray(c.parents) || c.parents.length > 2 || c.parents.some((id) => !validRevision(id) || id === c.id)) {
      throw new Error('The QC review history is damaged');
    }
    seen.add(c.id); size += c.snapshot.length;
    if (size > HISTORY_CHARS) throw new Error('The QC review history is too large');
    return { id: c.id, parents: [...c.parents], snapshot: c.snapshot };
  });
  return { version: 1, checkpoints };
}

// A reference to verified original readings, never an editing permission.
export function cleanReviewAudio(value) {
  if (value == null) return null;
  if (!validRevision(value.baselineId)) throw new Error('The original readings reference is damaged');
  return { baselineId: value.baselineId };
}

const num = (v) => typeof v === 'number' && Number.isFinite(v);
// A block's "sounds like" words, [[written, said], …], with anything malformed dropped.
export const cleanSay = (say) => (Array.isArray(say) ? say : [])
  .filter((p) => Array.isArray(p) && typeof p[0] === 'string' && typeof p[1] === 'string' && p[0].trim() && p[1].trim())
  .map(([w, s]) => [w.trim(), s.trim()]);

// state: { blocks, media, settings, view, app, notes }. Returns the object to save as JSON.
// notes: what the writer tells AI help about the programme (characters, setting, style).
export function toProject({ blocks, media = null, settings = {}, view = {}, app = '', notes = '', characters = [], scenes = [], words = [], comments = [], bookmarks = [], zones = [], recording = null, ownRecording = null, driveVideo = null, projectId = null, reviewHistory = null, reviewAudio = null, dialogueEdits = {} }) {
  return {
    scribecue: PROJECT_FORMAT,
    ...(validIdentity(projectId) ? { projectId } : {}),
    ...(reviewHistory != null ? { reviewHistory: cleanReviewHistory(reviewHistory) } : {}),
    ...(reviewAudio != null ? { reviewAudio: cleanReviewAudio(reviewAudio) } : {}),
    app,
    saved: new Date().toISOString(),
    ...(notes.trim() ? { notes } : {}),
    // Who's who for AI help, with pictures from the video (characters.js).
    ...(cleanCharacters(characters).length ? { characters: cleanCharacters(characters) } : {}),
    ...(cleanScenes(scenes).length ? { scenes: cleanScenes(scenes) } : {}),
    ...(cleanWords(words).length ? { words: cleanWords(words) } : {}),
    ...(cleanComments(comments, true).length ? { comments: cleanComments(comments, true) } : {}),
    ...(cleanBookmarks(bookmarks).length ? { bookmarks: cleanBookmarks(bookmarks) } : {}),
    ...(cleanZones(zones).length ? { zones: cleanZones(zones) } : {}),
    // Lines taken out of the dialogue lane or moved, for each of its sources.
    ...(Object.keys(cleanLaneEdits(dialogueEdits)).length ? { dialogueEdits: cleanLaneEdits(dialogueEdits) } : {}),
    media: media && media.name ? { name: media.name, size: media.size ?? null, duration: num(media.duration) ? media.duration : null } : null,
    ...(cleanRecording(recording) ? { recording: cleanRecording(recording) } : {}),
    ...(cleanOwnRecording(ownRecording) ? { ownRecording: cleanOwnRecording(ownRecording) } : {}),
    // Where the video is in the writer's own Google Drive (projectvideo.js).
    ...(cleanProjectVideo(driveVideo) ? { driveVideo: cleanProjectVideo(driveVideo) } : {}),
    // A QC package's: the smaller copy that stands in for its video (forPackage).
    ...(cleanVideoCopy(media?.copy) ? { videoCopy: cleanVideoCopy(media.copy) } : {}),
    settings,
    view,
    blocks: blocks.map(({ uid, start, end, text, speed, voice, dip, dipBy, vol, auto, fit, pinned, say, comments, qcReading, pickup, fix, extended, ownSecs, notes, edited, ai, heard }) => ({
      ...(validIdentity(uid) ? { uid } : {}),
      ...(cleanEdited(edited) ? { edited: cleanEdited(edited) } : {}),
      start, end, text,
      ...(cleanNotes(notes) ? { notes: cleanNotes(notes) } : {}),
      ...(cleanPickup(pickup) ? { pickup: cleanPickup(pickup) } : {}),
      ...(cleanFix(fix) ? { fix: cleanFix(fix) } : {}),
      ...(extended === true ? { extended: true } : {}),
      ...(num(ownSecs) && ownSecs > 0 ? { ownSecs } : {}),
      ...(Number.isSafeInteger(qcReading) && qcReading >= 8 ? { qcReading } : {}),
      ...(cleanComments(comments).length ? { comments: cleanComments(comments) } : {}),
      ...(speed ? { speed } : {}),
      ...(voice ? { voice } : {}),
      ...(num(dip) ? { dip } : {}),
      ...(num(dipBy) && dipBy ? { dipBy } : {}),
      ...(num(vol) ? { vol } : {}),
      ...(cleanSay(say).length ? { say: cleanSay(say) } : {}),
      ...(auto ? { auto: true } : {}),
      ...(fit ? { fit: true } : {}),
      ...(pinned ? { pinned: true } : {}),
      ...(ai === true ? { ai: true } : {}),
      ...(ai === true && typeof heard === 'string' && heard ? { heard: heard.slice(0, 200) } : {}),
    })),
  };
}

// Reads a parsed project file, checking it as it goes. Throws an Error that says what's
// wrong, in words for the person opening it.
export function fromProject(json) {
  if (!json || typeof json !== 'object' || !('scribecue' in json)) throw new Error('this isn’t a Scribecue project file');
  if (!num(json.scribecue) || json.scribecue > PROJECT_FORMAT) {
    throw new Error('it was saved by a newer version of Scribecue. Update Scribecue to open it');
  }
  if (!Array.isArray(json.blocks)) throw new Error('it has no blocks');
  const blocks = [], identities = new Set();
  for (const b of json.blocks) {
    if (!b || !num(b.start) || !num(b.end)) continue;
    if (validIdentity(b.uid)) {
      if (identities.has(b.uid)) throw new Error('two blocks have the same identity');
      identities.add(b.uid);
    }
    blocks.push({
      ...(validIdentity(b.uid) ? { uid: b.uid } : {}),
      ...(cleanEdited(b.edited) ? { edited: cleanEdited(b.edited) } : {}),
      ...(cleanComments(b.comments).length ? { comments: cleanComments(b.comments) } : {}),
      ...(Number.isSafeInteger(b.qcReading) && b.qcReading >= 8 ? { qcReading: b.qcReading } : {}),
      start: Math.max(0, b.start),
      end: Math.max(b.start, b.end),
      text: typeof b.text === 'string' ? b.text : '',
      ...(cleanNotes(b.notes) ? { notes: cleanNotes(b.notes) } : {}),
      ...(num(b.speed) ? { speed: b.speed } : {}),
      ...(typeof b.voice === 'string' && b.voice ? { voice: b.voice.slice(0, 300) } : {}),
      // An exact dip, from before 0.61, or none (0); the editor makes it relative.
      ...(num(b.dip) && b.dip >= 0 && b.dip <= 40 ? { dip: b.dip } : {}),
      ...(Number.isInteger(b.dipBy) && b.dipBy && Math.abs(b.dipBy) <= 40 ? { dipBy: b.dipBy } : {}),
      ...(Number.isInteger(b.vol) && b.vol >= 25 && b.vol <= 200 ? { vol: b.vol } : {}),
      ...(cleanSay(b.say).length ? { say: cleanSay(b.say) } : {}),
      ...(b.auto === true ? { auto: true } : {}),
      ...(b.fit === true ? { fit: true } : {}),
      ...(b.pinned === true ? { pinned: true } : {}),
      ...(cleanPickup(b.pickup) ? { pickup: cleanPickup(b.pickup) } : {}),
      ...(cleanFix(b.fix) ? { fix: cleanFix(b.fix) } : {}),
      ...(b.extended === true ? { extended: true } : {}),
      ...(num(b.ownSecs) && b.ownSecs > 0 ? { ownSecs: b.ownSecs } : {}),
      ...(b.ai === true ? { ai: true } : {}),
      ...(b.ai === true && typeof b.heard === 'string' && b.heard ? { heard: b.heard.slice(0, 200) } : {}),
    });
  }
  blocks.sort((a, z) => a.start - z.start);
  const m = json.media;
  const s = json.settings && typeof json.settings === 'object' ? json.settings : {};
  const v = json.view && typeof json.view === 'object' ? json.view : {};
  return {
    blocks,
    ...(validIdentity(json.projectId) ? { projectId: json.projectId } : {}),
    ...(json.reviewHistory != null ? { reviewHistory: cleanReviewHistory(json.reviewHistory) } : {}),
    ...(json.reviewAudio != null ? { reviewAudio: cleanReviewAudio(json.reviewAudio) } : {}),
    recording: cleanRecording(json.recording),
    ownRecording: cleanOwnRecording(json.ownRecording),
    driveVideo: cleanProjectVideo(json.driveVideo),
    videoCopy: cleanVideoCopy(json.videoCopy),
    comments: cleanComments(json.comments, true),
    bookmarks: cleanBookmarks(json.bookmarks),
    zones: cleanZones(json.zones),
    dialogueEdits: cleanLaneEdits(json.dialogueEdits),
    notes: typeof json.notes === 'string' ? json.notes : '',
    characters: cleanCharacters(json.characters),
    scenes: cleanScenes(json.scenes),
    words: cleanWords(json.words),
    media: m && typeof m.name === 'string' ? { name: m.name, size: num(m.size) ? m.size : null, duration: num(m.duration) ? m.duration : null } : null,
    settings: {
      ...(s.mode === 'write' || s.mode === 'transcribe' || s.mode === 'qc' ? { mode: s.mode } : {}),
      ...(num(s.offset) ? { offset: s.offset } : {}),
      ...(num(s.ttsSpeed) ? { ttsSpeed: s.ttsSpeed } : {}),
      ...(num(s.ttsBase) ? { ttsBase: s.ttsBase } : {}),
      ...(typeof s.ttsVoice === 'string' && s.ttsVoice ? { ttsVoice: s.ttsVoice } : {}),
      // How the programme dips under readings, and the Video / TTS slider, which block
      // dips and volumes build on.
      ...(typeof s.ttsSkipNotes === 'boolean' ? { ttsSkipNotes: s.ttsSkipNotes } : {}),
      // The "sounds like" words for every project that this script uses (saywords.js).
      ...(cleanEvery(s.ttsSay).length ? { ttsSay: cleanEvery(s.ttsSay) } : {}),
      ...(typeof s.ttsDuck === 'boolean' ? { ttsDuck: s.ttsDuck } : {}),
      ...(Number.isInteger(s.ttsDipDb) && s.ttsDipDb >= 1 && s.ttsDipDb <= 40 ? { ttsDipDb: s.ttsDipDb } : {}),
      ...(num(s.ttsDipFade) && s.ttsDipFade >= 0 && s.ttsDipFade <= 2 ? { ttsDipFade: s.ttsDipFade } : {}),
      ...(num(s.ttsMix) && s.ttsMix >= -1 && s.ttsMix <= 1 ? { ttsMix: s.ttsMix } : {}),
      ...(s.extendedAll === true ? { extendedAll: true } : {}),
      ...(s.ttsOff === true ? { ttsOff: true } : {}),
    },
    view: {
      ...(num(v.playhead) ? { playhead: Math.max(0, v.playhead) } : {}),
      ...(Number.isInteger(v.selected) ? { selected: v.selected } : {}),
    },
  };
}

// The names and terms added to this project, so the spelling check accepts them.
export const cleanWords = (w) => [...new Set((Array.isArray(w) ? w : [])
  .filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim().slice(0, 100)))].slice(0, 5000);

// A block's notes for the narrator, such as how to say a name. Never read aloud.
export const cleanNotes = (n) => (typeof n === 'string' && n.trim() ? n.slice(0, 2000) : '');
// A block's notes on one line, for its row in the list: lines joined with " / ", as in the
// block finder. The row cuts it off where it runs out of room.
export const rowNotes = (n) => cleanNotes(n).split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' / ').slice(0, 300);

// A block marked for the narrator to record again: { note }, the note maybe empty.
export const cleanPickup = (p) => (p && typeof p === 'object' ? { note: typeof p.note === 'string' ? p.note.slice(0, 500) : '' } : null);

// The project's recording files: { id, version, sent, grace?, drive?, video?, source? }, where sent is
// the lines of the last one, so the next can ask for the lines changed since (each with its
// block's uid, from 0.150, so a block added since is new rather than reworded), and grace is the
// one it was given, for the next to start from. drive and video: where the recording file and
// its video were sent through Google Drive, so the next version updates the same files;
// source, the video a smaller copy sent was made from. See
// toRecordingFile and docs/development/recording-drive.md.
export function cleanRecording(r) {
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !/^[a-z0-9]{16}$/.test(r.id)) return null;
  const sent = Array.isArray(r.sent) ? r.sent.filter((b) => b && num(b.start) && num(b.end) && typeof b.text === 'string')
    .map(({ start, end, text, uid }) => ({ start, end, text, ...(validIdentity(uid) ? { uid } : {}) })) : [];
  const drive = readDrive(r.drive), video = readSentVideo(r.video);
  // The video a smaller copy was made from, so it isn't sent again while that one is open.
  const s = r.source, source = video && s && typeof s.name === 'string' && Number.isSafeInteger(s.size) && s.size > 0 ? { name: s.name, size: s.size } : null;
  return {
    id: r.id, version: Number.isInteger(r.version) && r.version > 0 ? r.version : 0, sent,
    ...(GRACES.includes(r.grace) ? { grace: r.grace } : {}),
    ...(drive ? { drive } : {}),
    ...(video ? { video } : {}),
    ...(source ? { source } : {}),
  };
}

// The open project's voice, base speed and Skip notes, as kept with its autosave in this
// browser: { voice?, base?, skipNotes? }, or null. Restoring the autosave brings them back,
// so the project reads as it was, whatever the Text to speech setting says by then (Drive
// settings sync and other copies of Scribecue change that setting too).
export function cleanReading(r) {
  if (!r || typeof r !== 'object') return null;
  const out = {
    ...(typeof r.ttsVoice === 'string' && r.ttsVoice ? { voice: r.ttsVoice.slice(0, 300) } : {}),
    ...(num(r.ttsBase) && r.ttsBase > 0 ? { base: r.ttsBase } : {}),
    ...(typeof r.ttsSkipNotes === 'boolean' ? { skipNotes: r.ttsSkipNotes } : {}),
  };
  return Object.keys(out).length ? out : null;
}

// The writer's own recording of the project, in Record mode without a recording file:
// { id, version, sent, before, start?, grace? } (see nextOwn in recording.js), or null.
const cleanLines = (a) => (Array.isArray(a) ? a.filter((b) => b && num(b.start) && num(b.end) && typeof b.text === 'string')
  .map(({ start, end, text, uid }) => ({ start, end, text, ...(validIdentity(uid) ? { uid } : {}) })) : []);
export function cleanOwnRecording(r) {
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !/^[a-z0-9]{16}$/.test(r.id)) return null;
  const before = cleanLines(r.before);
  return {
    id: r.id, version: Number.isInteger(r.version) && r.version > 0 ? r.version : 1, sent: cleanLines(r.sent), before: before.length ? before : null,
    ...(num(r.start) && r.start >= 0 ? { start: r.start } : {}),
    ...(GRACES.includes(r.grace) ? { grace: r.grace } : {}),
  };
}

// The video saved with a project matches the one opened when name and size agree.
export const sameMedia = (saved, file) => !saved || (saved.name === file.name && (saved.size == null || saved.size === file.size));
