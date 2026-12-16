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
export function sendPlan({ last = null, fresh = false, open = null }) {
  if (!open) return { error: 'video' };
  const was = last?.video || null;
  const same = !!was && isShared(was, open);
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
