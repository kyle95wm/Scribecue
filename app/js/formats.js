// Subtitle parsing and serialisation (SRT + WebVTT).

const p2 = (n) => String(n).padStart(2, '0');
const p3 = (n) => String(n).padStart(3, '0');

// Accepts "01:02:03,456", "02:03.456", "3.5", "1:02" …
export function parseTime(s) {
  s = String(s).trim().replace(',', '.');
  if (!/^\d+(:\d+){0,2}(\.\d+)?$/.test(s)) return NaN;
  return s.split(':').map(Number).reduce((t, p) => t * 60 + p, 0);
}

export function fmtTime(t, sep = ',') {
  let ms = Math.round(Math.max(0, t) * 1000);
  const h = Math.floor(ms / 3600000); ms -= h * 3600000;
  const m = Math.floor(ms / 60000); ms -= m * 60000;
  const s = Math.floor(ms / 1000); ms -= s * 1000;
  return `${p2(h)}:${p2(m)}:${p2(s)}${sep}${p3(ms)}`;
}

// SMPTE timecode, hh:mm:ss:ff, at a video's frame rate. 29.97 and 59.94 count in drop-frame
// timecode, hh:mm:ss;ff, which skips two (or four) frame numbers each minute, except every
// tenth, so the timecode keeps to the clock. Other rates, 23.976 too, count every frame.
const nominal = (fps) => Math.round(fps);
export const isDropFrame = (fps) => nominal(fps) % 30 === 0 && Math.abs(fps - nominal(fps) * 1000 / 1001) < 0.005;
export function fmtTC(t, fps = 25) {
  const fr = nominal(fps);
  let n = Math.floor(Math.max(0, t) * fps + 1e-4); // the frame showing at t
  const df = isDropFrame(fps);
  if (df) {
    const drop = fr / 15, per10 = fr * 600 - drop * 9, perMin = fr * 60 - drop;
    const tens = Math.floor(n / per10), rest = n % per10;
    n += drop * 9 * tens + (rest > drop ? drop * Math.floor((rest - drop) / perMin) : 0);
  }
  const s = Math.floor(n / fr);
  return `${p2(Math.floor(s / 3600))}:${p2(Math.floor(s / 60) % 60)}:${p2(s % 60)}${df ? ';' : ':'}${p2(n % fr)}`;
}
// A typed time: SMPTE timecode at fps, or seconds as in parseTime.
export function parseTC(str, fps = 25) {
  const m = String(str).trim().match(/^(\d+):(\d{1,2}):(\d{1,2})[:;](\d{1,2})$/);
  if (!m) return parseTime(str);
  const fr = nominal(fps), [h, mi, s, f] = m.slice(1).map(Number);
  if (mi > 59 || s > 59 || f >= fr) return NaN;
  let n = ((h * 60 + mi) * 60 + s) * fr + f;
  if (isDropFrame(fps)) {
    const mins = h * 60 + mi;
    n -= (fr / 15) * (mins - Math.floor(mins / 10));
  }
  return n / fps;
}

// A block's text to speech speed, voice, dip, volume and "sounds like" words are kept in exported
// VTT files as notes just before the block. Other programs ignore notes.
const SPEED_NOTE = 'NOTE Scribecue text to speech speed:';
const VOICE_NOTE = 'NOTE Scribecue text to speech voice:';
// The dip note gives no dip (0), or, from before 0.61, an exact dip; the dip-by note how
// much more than the setting (less if negative).
const DIP_NOTE = 'NOTE Scribecue programme lowered by (dB):';
const DIP_BY_NOTE = 'NOTE Scribecue programme lowered more than set by (dB):';
const VOL_NOTE = 'NOTE Scribecue reading volume (%):';
const SAY_NOTE = 'NOTE Scribecue sounds like:';
const EXTENDED_NOTE = 'NOTE Scribecue extended block';
// What a note says about the block after it: { speed }, { voice }, { dip }, { dipBy },
// { vol }, { extended } or { say: [[written, said], …] }.
function readNote(block) {
  block = block.trim();
  const m = block.match(/^NOTE Scribecue text to speech speed: (\d+(?:\.\d+)?)$/);
  if (m) return { speed: +m[1] };
  const v = block.match(/^NOTE Scribecue text to speech voice: (\S.*)$/);
  if (v) return { voice: v[1].trim() };
  const d = block.match(/^NOTE Scribecue programme lowered by \(dB\): (\d+(?:\.\d+)?)$/);
  if (d) return { dip: +d[1] };
  const by = block.match(/^NOTE Scribecue programme lowered more than set by \(dB\): ([+-]?\d+)$/);
  if (by) return { dipBy: +by[1] };
  const vol = block.match(/^NOTE Scribecue reading volume \(%\): (\d+)$/);
  if (vol) return { vol: +vol[1] };
  if (block === EXTENDED_NOTE) return { extended: true };
  if (block.startsWith(SAY_NOTE)) {
    const say = block.split('\n').slice(1).map((l) => l.split(' = ')).filter((p) => p.length >= 2 && p[0].trim())
      .map(([w, ...s]) => [w.trim(), s.join(' = ').trim()]).filter(([, s]) => s);
    return say.length ? { say } : {};
  }
  return null;
}

// Text from elsewhere, tidied: spaces from other apps (tabs, non-breaking and other
// widths) become ordinary ones, several in a row become one, other line breaks become
// ordinary ones, and invisible characters (zero-width spaces, soft hyphens, word joiners,
// byte order marks) are left out. What anyone sees or hears stays the same: quotation
// marks, dashes and letters are as they were.
export const tidyText = (text) => String(text)
  .replace(/\r\n?|[\u2028\u2029]/g, '\n')
  .replace(/[\u00AD\u200B\u2060\uFEFF]/g, '')
  .replace(/[\t\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, ' ')
  .replace(/ {2,}/g, ' ');

// WebVTT writes &, < and > as character references, and some files use others for spaces
// and text direction. SRT has none, so its text is left as it is.
const VTT_REFS = { amp: '&', lt: '<', gt: '>', nbsp: ' ', lrm: '', rlm: '' };
const fromVtt = (s) => s.replace(/&(amp|lt|gt|nbsp|lrm|rlm);/g, (m, e) => VTT_REFS[e]);
// Block text for a VTT file: & and < as references, so players don't take them for tags,
// except the italic, bold and underline tags blocks may have.
const toVtt = (s) => s.replace(/&/g, '&amp;').replace(/<(?!\/?[ibu]>)/gi, '&lt;');

// A time line whose arrow was mistyped, such as ->, –> or --->, with a time either side: [start, end].
const TYPO_ARROW = /^\s*(\d+:[\d:.,]+)\s*[-–—]+\s*>\s*(\d+:[\d:.,]+)(?:\s|$)/;

export const parseSubs = (text) => readSubs(text).cues;

// A script's blocks, and what couldn't be read: { cues, skipped }. Each skipped one has the
// block's number in the file, or, for words with no time of their own (such as after an
// empty line inside a block), the number of the block they come after: { number } or { after }.
export function readSubs(text) {
  text = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const vtt = /^WEBVTT(?:[ \t]|\n|$)/.test(text);
  const cues = [], skipped = [];
  let notes = {}; // from notes since the last block, for the next one
  let last = 0; // the number of the block before
  for (const [n, block] of text.split(/\n[ \t]*\n/).entries()) {
    const lines = block.replace(/^\n+/, '').split('\n');
    const own = /^\s*\d+\s*$/.test(lines[0]) ? +lines[0] : null;
    let i = lines.findIndex((l) => l.includes('-->')), times;
    if (i >= 0) times = lines[i].match(TYPO_ARROW)?.slice(1) || lines[i].split('-->');
    else {
      i = lines.slice(0, 2).findIndex((l) => TYPO_ARROW.test(l));
      if (i >= 0) times = lines[i].match(TYPO_ARROW).slice(1);
    }
    if (!times) {
      const note = readNote(block);
      if (note) { Object.assign(notes, note); continue; }
      if (vtt && (n === 0 || /^(NOTE|STYLE|REGION)(\s|$)/.test(lines[0]))) continue;
      if (!lines.some((l, k) => l.trim() && !(k === 0 && own != null))) continue; // empty, or only a number
      if (own != null) { skipped.push({ number: own }); last = own; notes = {}; }
      else if (skipped.at(-1)?.after !== last) skipped.push({ after: last });
      continue;
    }
    last = own ?? last + 1;
    const [a, b = ''] = times;
    const start = parseTime(a);
    const end = parseTime(b.trim().split(/\s+/)[0] || '');
    if (Number.isNaN(start) || Number.isNaN(end)) { skipped.push({ number: last }); notes = {}; continue; } // its notes go with it
    const said = lines.slice(i + 1).join('\n');
    const cue = { start, end: Math.max(end, start), text: tidyText(vtt ? fromVtt(said) : said).trim() };
    if (notes.speed) cue.speed = notes.speed;
    if (notes.voice) cue.voice = notes.voice;
    if (notes.dip != null) cue.dip = notes.dip;
    if (notes.dipBy != null) cue.dipBy = notes.dipBy;
    if (notes.vol != null) cue.vol = notes.vol;
    if (notes.say) cue.say = notes.say;
    if (notes.extended) cue.extended = true;
    notes = {};
    cues.push(cue);
  }
  return { cues: cues.sort((x, y) => x.start - y.start), skipped };
}

// Says what a script had that couldn't be read, by number, to find it in the file. '' if nothing.
const NAMED = 5;
export function skippedNote(skipped, what = 'block') {
  const n = skipped?.length;
  if (!n) return '';
  const names = skipped.slice(0, NAMED).map((s) => (s.number != null ? `number ${s.number}` : s.after ? `the one after number ${s.after}` : 'the one at the start'));
  if (n > NAMED) names.push(`${n - NAMED} more`);
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  return `${n} ${what}${n === 1 ? '' : 's'} couldn’t be read and ${n === 1 ? 'was' : 'were'} left out: ${list}`;
}

const clean = (s) => s.replace(/\n{2,}/g, '\n').trim();

export function toSRT(cues) {
  return cues.map((c, i) =>
    `${i + 1}\n${fmtTime(c.start)} --> ${fmtTime(c.end)}\n${clean(c.text)}`).join('\n\n') + '\n';
}

export function toVTT(cues) {
  const say = (c) => (c.say?.length ? `${SAY_NOTE}\n${c.say.map(([w, s]) => `${w} = ${s}`).join('\n')}\n\n` : '');
  return 'WEBVTT\n\n' + cues.map((c, i) => (c.speed ? `${SPEED_NOTE} ${c.speed}\n\n` : '') + (c.voice ? `${VOICE_NOTE} ${c.voice}\n\n` : '') + (c.dip != null ? `${DIP_NOTE} ${c.dip}\n\n` : '') +
    (c.dipBy ? `${DIP_BY_NOTE} ${c.dipBy > 0 ? '+' : ''}${c.dipBy}\n\n` : '') + (c.vol ? `${VOL_NOTE} ${c.vol}\n\n` : '') + (c.extended ? `${EXTENDED_NOTE}\n\n` : '') + say(c) +
    `${i + 1}\n${fmtTime(c.start, '.')} --> ${fmtTime(c.end, '.')}\n${toVtt(clean(c.text))}`).join('\n\n') + '\n';
}

// Frazier's .adc scripts: JSON, with each block in cue_points as { start, end } in
// milliseconds and its text as HTML. A word marked <abbr class="speech" title="…"> is
// said as its title, which becomes one of the block's "sounds like" words. A block's speed
// is a code for one of Frazier's speeds, the same as Scribecue's, and the project's
// base_speed is a percentage (100 is normal): { cues, base, voice }, with base as a
// fraction and voice the document's Google voice, as a Scribecue voice id ('' if none).
const ADC_SPEEDS = { 0: 1, 1: 1.15, 2: 1.3, 3: 1.5, 4: 2, 99: 0.85, 98: 0.7 };
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? m;
  const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1);
  return n === 160 ? ' ' : String.fromCodePoint(n);
});
export function adcText(html) {
  const say = [];
  const text = decode(String(html || '')
    .replace(/<abbr\b[^>]*\bclass="[^"]*\bspeech\b[^"]*"[^>]*>([\s\S]*?)<\/abbr>/gi, (m, inner) => {
      const title = m.match(/\btitle="([^"]*)"/i);
      const written = decode(inner.replace(/<[^>]*>/g, '')).trim();
      const said = title ? decode(title[1]).trim() : '';
      if (written && said && !say.some(([w]) => w === written)) say.push([written, said]);
      return inner;
    })
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>\s*<p\b[^>]*>/gi, '\n').replace(/<[^>]*>/g, ''))
    .split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim()).join('\n').replace(/\n{2,}/g, '\n').trim();
  return { text, say };
}

export function parseAdc(text) {
  let doc;
  try { doc = JSON.parse(text.replace(/^﻿/, '')); } catch { return { cues: [], base: 1, skipped: [] }; }
  if (!Array.isArray(doc?.cue_points)) return { cues: [], base: 1, skipped: [] };
  const base = doc.base_speed >= 50 && doc.base_speed <= 150 ? Math.round(doc.base_speed) / 100 : 1;
  const voice = isAdcVoice(doc.voice) ? 'google:' + doc.voice : '';
  const timed = (c) => Number.isFinite(c?.start) && Number.isFinite(c?.end);
  const skipped = doc.cue_points.flatMap((c, i) => (timed(c) ? [] : [{ number: i + 1 }]));
  const cues = doc.cue_points.filter(timed).map((c) => {
    const { text: t, say } = adcText(c.text);
    const start = Math.max(0, c.start) / 1000;
    const cue = { start, end: Math.max(c.end / 1000, start), text: tidyText(t).trim() };
    const speed = ADC_SPEEDS[c.speed] ?? 1;
    if (speed !== 1) cue.speed = speed;
    // Frazier names a Google voice for every block; one other than the document's is the
    // block's own, such as a second voice for translated dialogue.
    if (isAdcVoice(c.voice) && c.voice !== doc.voice) cue.voice = 'google:' + c.voice;
    if (say.length) cue.say = say;
    return cue;
  }).sort((x, y) => x.start - y.start);
  return { cues, base, voice, skipped };
}
const isAdcVoice = (v) => typeof v === 'string' && /^[a-z]{2,3}-[A-Z]{2}-\w+-\w+$/.test(v);

// The voices a script brings, to ask whether to use them: the document's (main), then
// each block voice, with how many blocks read with it.
export function scriptVoices({ cues, voice }) {
  const out = voice ? [{ uri: voice, main: true, blocks: cues.filter((c) => !c.voice).length }] : [];
  for (const c of cues) {
    if (!c.voice) continue;
    const v = out.find((o) => !o.main && o.uri === c.voice);
    if (v) v.blocks++; else out.push({ uri: c.voice, main: false, blocks: 1 });
  }
  return out;
}
// The script's timings were made with its voices, so they hold when every one of them is
// here to read with, and no block falls back to another voice for want of one.
export function scriptVoicesHere({ cues, voice }, here) {
  const list = scriptVoices({ cues, voice });
  return list.length > 0 && list.every((v) => here.includes(v.uri)) && (!!voice || cues.every((c) => c.voice));
}
// Each block voice swapped for the one picked: swaps maps a voice to another, or to '' for
// the project's voice (main). A block left with the project's voice has none of its own.
export function swapVoices(cues, swaps, main) {
  for (const c of cues) {
    if (!c.voice || !(c.voice in swaps)) continue;
    const to = swaps[c.voice];
    if (to && to !== main) c.voice = to; else delete c.voice;
  }
  return cues;
}
