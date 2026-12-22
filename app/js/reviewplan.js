// A reviewer's video made in the browser, without ffmpeg (review-worker.js does the work).
// These are the parts that need no browser. It follows what ffmpeg makes (ffcmd.js and
// ffmpeg/server.py): the same size, times and pauses, with the timecode in the
// same places.
import { fmtTC } from './formats.js';

// The picture's size, no bigger than it is, with even sides as H.264 wants. height: 0 for its own.
export function outSize(width, height, wanted = 0) {
  const even = (n) => Math.max(2, Math.round(n / 2) * 2), own = Math.max(2, Math.floor(height / 2) * 2);
  const h = wanted ? Math.min(wanted, own) : own;
  return { width: even(width * h / height), height: h };
}
// Bits a second for H.264: about 1.8 million at 720p and 24 frames. A bigger picture, or more
// frames, needs less than its share.
export const reviewBitrate = (width, height, fps) => Math.round(1.8e6 * ((width * height) / 921600) ** 0.75 * Math.sqrt(Math.max(1, fps) / 24));

// Frames go out at a steady rate, whatever the video's own. The first that shows a picture due
// at t, so those before it show the one before: each picture goes to the nearest frame.
export const firstFrame = (t, fps) => Math.max(0, Math.ceil(t * fps - 0.5 - 1e-6));
// When a picture at t in the programme shows once the pauses, [{ at, secs }], are put in: one
// at a pause waits for it to end, so the picture before it is held.
export function pausedTime(pauses) {
  const list = [...pauses].sort((a, b) => a.at - b.at);
  let i = 0, added = 0, last = -Infinity;
  return (t) => {
    if (t < last) { i = 0; added = 0; }
    last = t;
    while (i < list.length && list[i].at <= t + 1e-6) added += list[i++].secs;
    return t + added;
  };
}
// The timecode on frame n, counting from 0 at the script's rate, as in the spreadsheet.
export const frameTC = (n, fps) => fmtTC((n + 0.01) / fps, fps);
