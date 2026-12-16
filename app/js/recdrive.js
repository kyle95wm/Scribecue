// Recording files sent through the writer's Google Drive: the latest version is kept there,
// sealed, beside the video, and the narrator's Scribecue fetches it. No DOM or network here:
// tested in tests/recdrive.test.mjs. The design: docs/development/recording-drive.md.
//
// The key travels in the recording file the narrator has, so it's the same for every
// version. A version's nonce is random, kept as the first 12 bytes of the Drive file, so no
// two versions share one. The extra data names the recording's project, so another
// project's file can't be swapped in.

import { importKey, newKey, isShared, cleanName } from './sharedvideo.js';

export const NONCE = 12;
export const NAME_EXT = '.scribecuerecording'; // the sealed copy's name in Drive
const extra = (project) => new TextEncoder().encode(`scribecue-recording:${project}`);

// A version for Drive: the recording file, or the "ended" note, as bytes.
export async function sealRecording(key, project, json) {
  const iv = crypto.getRandomValues(new Uint8Array(NONCE));
  const plain = new TextEncoder().encode(JSON.stringify(json));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: extra(project) }, await importKey(key), plain));
  const out = new Uint8Array(NONCE + sealed.length);
  out.set(iv); out.set(sealed, NONCE);
  return out;
}
// Throws an Error with code 'damaged' if it isn't this project's, or was changed.
export async function openRecording(key, project, bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  try {
    if (b.length <= NONCE + 16) throw new Error('short');
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, NONCE), additionalData: extra(project) }, await importKey(key), b.subarray(NONCE));
    return JSON.parse(new TextDecoder().decode(plain));
  } catch {
    throw Object.assign(new Error('the recording file in Google Drive is damaged'), { code: 'damaged' });
  }
}

// What's left in Drive in place of a recording file the writer started over from.
export const endedNote = (project) => ({ scribecueRecordingEnded: 1, project });
export const isEnded = (json) => !!json && typeof json === 'object' && json.scribecueRecordingEnded === 1;

// What sending a version through Drive does. last: the project's recording ({ id, version,
// sent, drive?, video? }, see cleanRecording), or null. fresh: starting over at version 1.
// open: the video open now ({ name, size }), or null.
// Returns { error } or:
//  video: 'send' (upload the open video) or 'keep' (the one sent before is this one);
//  drops: a video sent before that this one replaces, to delete once the version is in;
//  drive: { id, key } of the recording file to update, or { key } for a new one;
//  ends: the recording file of the version started over from, to leave the "ended" note in.
// A smaller copy sent before counts as the open video when last.source, the video it was made
// from, is the one open.
export function sendPlan({ last = null, fresh = false, open = null }) {
  if (!open) return { error: 'video' };
  const was = last?.video || null;
  const from = last?.source;
  const same = !!was && (isShared(was, open) || (!!from && from.name === open.name && from.size === open.size));
  const reuse = !fresh && last?.drive;
  return {
    video: same ? 'keep' : 'send',
    drops: !same && was ? was : null,
    drive: reuse ? { id: last.drive.id, key: last.drive.key } : { key: newKey() },
    ends: fresh && last?.drive ? last.drive : null,
  };
}
// The video's entry for the recording file, once it's in Drive.
export const sentVideo = ({ id, key, file, duration = null }) =>
  ({ id, key, name: cleanName(file.name), size: file.size, duration: Number.isFinite(duration) && duration > 0 ? duration : null });

// ---- a smaller copy for the narrator
//
// Narrators don't need a sharp picture: they aren't checking it. A smaller copy is quicker to
// send and to download. Offered when the video is taller than SMALL_HEIGHT, or more than
// SMALL_RATE bits a second (about 1.8 GB an hour).
export const SMALL_HEIGHT = 720;
export const SMALL_RATE = 4e6;
// What a 720p copy at CRF 26 comes to, roughly: the picture, and the sound at 192 kbit/s.
const COPY_RATE = 1.2e6 + 192e3;
// video: { height, size, duration }, as far as known. Returns null when a copy wouldn't be
// worth it, or { estimate }: its likely size in bytes, null if the length isn't known.
export function smallerOffer({ height = 0, size = 0, duration = null } = {}) {
  const long = Number.isFinite(duration) && duration > 0;
  const rate = long && size > 0 ? (size * 8) / duration : 0;
  if (!(height > SMALL_HEIGHT) && !(rate > SMALL_RATE)) return null;
  const estimate = long ? Math.round((duration * COPY_RATE) / 8) : null;
  if (estimate != null && size > 0 && estimate > size * 0.8) return null; // hardly smaller
  return { estimate };
}
// Whether a copy is as long as the video it was made from. Takes are placed by time, so a copy
// that isn't would put the narration out of sync. Within 0.1 s, as the narrator's own check
// (recording.js, sameVideo): containers can end the sound a frame or two after the picture.
export const sameLength = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 0.1;
// The copy's name: the video's, marked as the narrator's, as an MP4.
export const copyName = (name) => `${String(name).replace(/\.[^.]+$/, '')} - narrator.mp4`;

// ---- the narrator's side: new versions
//
// The narrator's Scribecue fetches the latest version from Drive now and then, never while a
// take is being recorded. What a fetched version means for the recording open: have
// ({ project, version }) and got, the opened JSON.
//  'ended': the writer started over; this recording gets no more versions.
//  'other': another project's file, which shouldn't happen: left alone.
//  'newer': a later version, to offer.
//  'none': the same version, or an older one.
export const CHECK_EVERY = 5 * 60e3;
export function versionStep(have, got) {
  if (isEnded(got)) return 'ended';
  if (!got || typeof got !== 'object' || got.project !== have.project) return 'other';
  const v = Number.isInteger(got.version) && got.version > 0 ? got.version : 1;
  return v > (have.version || 1) ? 'newer' : 'none';
}

// ---- the narrator's side: removing downloaded videos
//
// A downloaded video is removed once the writer has stopped sending it and the narrator
// hasn't opened the recording for 14 days. Never on a guess: only Drive's definite answers
// count, two of them at least a day apart.
export const DAY = 24 * 3600e3;
export const KEEP_DAYS = 14;
// What Drive's answer for the recording file says about one of its videos: 'gone' (the
// file is gone, is the ended note, or now sends another video), 'here', or 'unknown'
// (offline, refused, a server error, or a file that couldn't be opened).
// status: the HTTP status, or 0 for no answer. json: the opened file, or null.
export function driveAnswer({ status, json = null, video }) {
  if (status === 404) return 'gone';
  if (status !== 200 || !json || typeof json !== 'object') return 'unknown';
  if (isEnded(json)) return 'gone';
  return json.video?.id === video ? 'here' : 'gone';
}
// One video's record after an answer, and whether to remove the video now.
// entry: { opened, gone }; open: its recording is open now.
export function tidyStep(entry, answer, { now, open = false }) {
  if (answer === 'here') return { entry: { ...entry, gone: null }, remove: false };
  if (answer !== 'gone') return { entry, remove: false };
  if (!entry.gone) return { entry: { ...entry, gone: now }, remove: false };
  const remove = !open && now - entry.gone >= DAY && now - (entry.opened || 0) >= KEEP_DAYS * DAY;
  return { entry, remove };
}
// Whether the daily check is due.
export const tidyDue = (last, now) => !(now - (last || 0) < DAY);
