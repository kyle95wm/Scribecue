// Kokoro voices in the browser, for the web version of Scribecue: the parts of reading a
// block that don't need the model, kept apart from kokoro-worker.js so they can be tested
// outside a browser.
import { writeWav } from './audio.js';

// kokoro-js reads at most about 500 sounds at once and drops the rest, so a long block is
// read a few sentences at a time and joined up. A sentence that's too long on its own is
// split between words. Blocks are rarely that long.
export const MOST_AT_ONCE = 350; // characters
export function chunks(text, most = MOST_AT_ONCE) {
  if (text.length <= most) return [text];
  const pieces = [];
  for (const { segment } of new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)) {
    if (segment.length <= most) { pieces.push(segment); continue; }
    let cur = '';
    for (const word of segment.split(/(?<=\s)/)) {
      if (cur && (cur + word).length > most) { pieces.push(cur); cur = ''; }
      cur += word;
    }
    pieces.push(cur);
  }
  const out = [];
  let cur = '';
  for (const p of pieces) {
    if (cur && (cur + p).length > most) { out.push(cur.trim()); cur = ''; }
    cur += p;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

// Joins the parts of a reading and makes it a 24 kHz mono 16-bit WAV file, as the Kokoro
// container sends. A part with NaN in it is a reading with no sound, as half precision
// makes: better to say so than to time a block to silence.
export function joinReading(parts, rate) {
  const pcm = new Int16Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    for (let i = 0; i < p.length; i++) {
      const x = p[i];
      if (Number.isNaN(x)) throw new Error('Kokoro made a reading with no sound');
      pcm[at++] = Math.round(Math.max(-1, Math.min(1, x)) * 32767);
    }
  }
  return { pcm, secs: pcm.length / rate, wav: () => writeWav(pcm, rate).arrayBuffer() };
}

// What the speed check reads (see check in kokoro-worker.js).
export const CHECK_TEXT = 'A woman in a long grey coat crosses the empty square, stops by the fountain, and looks back over her shoulder.';
