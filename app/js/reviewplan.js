// A reviewer's video made in the browser, without ffmpeg (review-worker.js does the work).
// These are the parts that need no browser. It follows what ffmpeg makes (ffcmd.js and
// ffmpeg/server.py): the same size, times and pauses, with the timecode and script in the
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

// How the script is drawn on a picture this high, as scriptStyle in ffcmd.js: libass's screen
// is 288 high, and its sizes are a line's height, 1.164 of the letters' size in DejaVu Sans.
const SIZES = { s: 16, m: 20, l: 25, xl: 30 }, BOXES = { none: 0, light: 0.45, dark: 0.75, solid: 1 };
export function scriptLook({ size = 'm', bg = 'none', pos = 'bottom' }, height) {
  const u = height / 288, line = (SIZES[size] || SIZES.m) * u;
  return { line, font: line / 1.164, box: BOXES[bg] ?? 0, top: pos === 'top', margin: 50 * u, side: 12 * u, edge: 2 * u };
}
// Text as lines no wider than max: its own breaks kept, with formatting tags left out.
export function wrapLines(text, max, widthOf) {
  const out = [];
  for (const para of String(text).replace(/<\/?[ibu]>/gi, '').split('\n').map((p) => p.trim()).filter(Boolean)) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && widthOf(next) > max) { out.push(line); line = word; } else line = next;
    }
    out.push(line);
  }
  return out;
}
// What the script says at t, going forwards: blocks sorted by start. Its value stays the same
// array until it changes, so it's drawn once.
export function scriptAt(blocks) {
  const list = blocks.filter((b) => String(b.text).trim()).sort((a, b) => a.start - b.start);
  let i = 0, on = [];
  return (t) => {
    if ((i < list.length && list[i].start <= t) || on.some((b) => b.end <= t)) {
      while (i < list.length && list[i].start <= t) on.push(list[i++]);
      on = on.filter((b) => b.end > t);
    }
    return on;
  };
}
