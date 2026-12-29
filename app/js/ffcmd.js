// ffmpeg commands that put an exported full mix into the video, for people with ffmpeg on
// their own computer: the same as ffmpeg/server.py does in Docker. The picture, subtitles
// and other tracks are copied; only the mix is encoded.

import { fmtTC } from './formats.js';

export const CMD_VIDEOS = ['mp4', 'm4v', 'mov', 'mkv', 'webm'];

// A file name quoted for the shell of the computer it's shown on. On a Mac or Linux, single
// quotes, inside which nothing is special: in double quotes, zsh and bash take a ! as a
// history command, such as in "Warped!.mp4". On Windows, double quotes, which the Command
// Prompt needs; ! is ordinary there.
const onWindows = () => /^win/i.test(globalThis.navigator?.userAgentData?.platform || globalThis.navigator?.platform || '');
export const quote = (name, win = onWindows()) => (win ? `"${name}"` : `'${name.replace(/'/g, `'\\''`)}'`);

// video, mix, out: file names; tracks: the video's audio tracks (0 when there are none).
// Returns { add, replace }, or null for a file ffmpeg can't put the mix in this way.
export function ffmpegCommands({ video, mix, out, tracks = 1 }) {
  const ext = video.split('.').pop().toLowerCase();
  if (!CMD_VIDEOS.includes(ext)) return null;
  const n = Math.max(0, tracks);
  // WebM holds only Opus or Vorbis.
  const codec = (k) => (ext === 'webm' ? `-c:a:${k} libopus -b:a:${k} 192k` : `-c:a:${k} aac -b:a:${k} 256k`);
  const start = `ffmpeg -i ${quote(video)} -i ${quote(mix)}`;
  const subs = ext === 'mkv' ? '-map 0:s? -map 0:t?' : '-map 0:s?';
  return {
    add: `${start} -map 0:v -map 0:a? -map 1:a ${subs} -c copy ${codec(n)} ` +
      `-metadata:s:a:${n} title="Audio description" -disposition:a:${n} visual_impaired+descriptions ${quote(out)}`,
    replace: `${start} -map 0:v -map 1:a ${subs} -c copy ${codec(0)} -disposition:a:0 default ${quote(out)}`,
  };
}

// The filter that holds the picture at each pause, as ffmpeg/server.py makes it, for a file
// of its own: a film's pauses make it too long for a command. pauses: [{ at, secs }].
const sums = (t) => (t.length < 2 ? t[0] ?? '0' : `(${sums(t.slice(0, t.length >> 1))}+${sums(t.slice(t.length >> 1))})`);
// rate and then: for a reviewer's video, its frame rate and what's burnt in after the pauses.
export function holdFilter(pauses, rate = 'source_fps', then = 'format=yuv420p') {
  const moved = sums(pauses.map(({ at, secs }) => `gte(T\\,${at.toFixed(6)})*${secs.toFixed(6)}`));
  return `[0:v:0]setpts=PTS-STARTPTS+${moved}/TB,fps=fps=${rate}:start_time=0,tpad=stop=-1:stop_mode=clone,${then}[v]\n`;
}

// Makes an extended video from the video, the mix and that file. The picture has to be
// encoded again, and it stops with the sound.
export function extendedCommand({ video, mix, filter, out }) {
  const coded = out.toLowerCase().endsWith('.webm')
    ? '-c:v libvpx-vp9 -deadline realtime -cpu-used 6 -row-mt 1 -b:v 0 -crf 30 -c:a libopus -b:a 192k'
    : '-c:v libx264 -preset veryfast -crf 18 -c:a aac -b:a 256k';
  return `ffmpeg -i ${quote(video)} -i ${quote(mix)} -filter_complex_script ${quote(filter)} -map "[v]" -map 1:a ${coded} -shortest ${quote(out)}`;
}

// A copy of the video with the script and the timecode burnt in, as ffmpeg/server.py makes
// it, for people with ffmpeg of their own. opts: { subs, timecode, size, height }, height being
// the most lines the picture keeps (480, 720 or 1080), or 0 for the video's own size. rate: the
// frame rate as ffmpeg writes it, such as 30000/1001. srt: a file name of letters, digits,
// spaces, dots, dashes and underscores, which needs no escaping in a filter.
// The script looks as it does over the video (see ffmpeg/server.py): size, bg and pos are
// the "Text over the video" settings.
export const BURN_HEIGHTS = [0, 480, 720, 1080];
// The resolutions worth offering for a video `source` lines high: only those that make it
// smaller, since the others would look the same as the original. 0 if unknown: all of them.
export const burnHeights = (source) => BURN_HEIGHTS.filter((h) => !h || !source || h < source);
// The resolution to use: the one chosen, or the original when the video is already smaller.
export const burnHeight = (chosen, source) => (burnHeights(source).includes(chosen) ? chosen : 0);
export const scaleTo = (h) => `scale=-2:min(${h}\\,trunc(ih/2)*2)`;
export const BURN_SIZES = { s: 16, m: 20, l: 25, xl: 30 };
const BOXES = { none: null, light: '8C', dark: '40', solid: '00' };
export function scriptStyle({ size = 'm', bg = 'none', pos = 'bottom' }) {
  const box = BOXES[bg] ?? null;
  const look = box === null ? ['BorderStyle=1', 'OutlineColour=&H00000000&', 'BackColour=&H80000000&', 'Outline=2', 'Shadow=3']
    : ['BorderStyle=3', `OutlineColour=&H${box}000000&`, 'BackColour=&HFF000000&', 'Outline=2', 'Shadow=0'];
  return [`FontSize=${BURN_SIZES[size] ?? 20}`, 'PrimaryColour=&H00FFFFFF&', ...look, `Alignment=${pos === 'top' ? 8 : 2}`,
    'MarginV=50', 'MarginL=12', 'MarginR=12'];
}
// A heads-up burnt in: lead, the script showing faded up to LEAD seconds before its block;
// ahead (3 or 5, 0 for off), the next block's timecode at the top right, with a countdown
// for its last seconds. Either needs the script as an ASS file (see burnASS), not an SRT.
export const LEAD = 3;
export const AHEADS = [3, 5];
export const needsASS = (opts) => !!((opts.subs && opts.lead) || AHEADS.includes(opts.ahead));
export const needsSubs = (opts) => !!(opts.subs || AHEADS.includes(opts.ahead));
// opts.rate: the picture is put at that rate first, since the timecode counts frames. held:
// holdFilter has done that already.
export function burnFilter(opts, rate, srt, held = false) {
  const { subs, timecode, height } = opts;
  const parts = opts.rate && !held ? [`fps=fps=${opts.rate}:start_time=0`] : [];
  if (BURN_HEIGHTS.includes(height) && height) parts.push(scaleTo(height));
  if (timecode) {
    const drop = rate === '30000/1001' || rate === '60000/1001';
    parts.push(`drawtext=font=monospace:timecode='00\\:00\\:00\\${drop ? ';' : ':'}00':rate=${rate}` +
      ':fontsize=h/24:fontcolor=white:x=h/72:y=h/72:box=1:boxcolor=black@0.67:boxborderw=6');
  }
  if (needsASS(opts)) parts.push(`subtitles=filename='${srt}'`); // its styles are in it
  else if (subs) {
    // force_style numbers positions as SSA does, where the top centre is 6, not ASS's 8.
    const style = scriptStyle(opts).join('\\,').replace('Alignment=8', 'Alignment=6');
    parts.push(`subtitles=filename='${srt}':force_style='${style}'`);
  }
  parts.push('format=yuv420p');
  return parts.join(',');
}
// The script as an ASS file, for a heads-up (see LEAD). It has the same screen as ffmpeg
// gives an SRT, 384 × 288, so the script looks the same as without one. blocks: { start,
// end, text }, in seconds; fps: for the timecodes, which count from 0, as the burnt-in one.
// A faded block waits for the one before it to end, so two never share the picture. The
// corner shows the next block from when the one before it ends, or earlier, for the
// countdown, but never before the one before it starts.
const assTime = (t) => {
  const cs = Math.round(Math.max(0, t) * 100);
  return `${Math.floor(cs / 360000)}:${String(Math.floor(cs / 6000) % 60).padStart(2, '0')}:${String(Math.floor(cs / 100) % 60).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
};
// Block text as ASS: italic, bold and underline tags as ASS tags; braces and backslashes,
// which ASS reads as codes, made harmless.
export const assText = (text) => String(text).replace(/\n{2,}/g, '\n').trim()
  .replace(/\\/g, '\\\u2060').replace(/[{}]/g, (c) => (c === '{' ? '(' : ')'))
  .replace(/<(\/?)([ibu])>/gi, (m, close, k) => `{\\${k.toLowerCase()}${close ? 0 : 1}}`)
  .replace(/\n/g, '\\N');
const FADED = '{\\alpha&H80&}';
export function burnASS(blocks, opts, fps = 25) {
  const { subs, lead } = opts, ahead = AHEADS.includes(opts.ahead) ? opts.ahead : 0;
  const style = Object.fromEntries(scriptStyle(opts).map((kv) => kv.split('=')));
  const fields = (name, font, size, s) => [name, font, size, s.PrimaryColour, '&H000000FF&', s.OutlineColour, s.BackColour,
    0, 0, 0, 0, 100, 100, 0, 0, s.BorderStyle, s.Outline, s.Shadow, s.Alignment, s.MarginL, s.MarginR, s.MarginV, 1].join(',');
  // The corner as the burnt-in timecode at the top left: a twenty-fourth of the height, on a box.
  const corner = { PrimaryColour: '&H00FFFFFF&', OutlineColour: '&H55000000&', BackColour: '&HFF000000&', BorderStyle: 3, Outline: 2,
    Shadow: 0, Alignment: 9, MarginL: 4, MarginR: 6, MarginV: 6 };
  const out = ['[Script Info]', 'ScriptType: v4.00+', 'PlayResX: 384', 'PlayResY: 288', 'ScaledBorderAndShadow: yes', 'WrapStyle: 0', '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: ${fields('Script', 'DejaVu Sans', style.FontSize, style)}`,
    `Style: ${fields('Next', 'DejaVu Sans Mono', 12, corner)}`, '',
    '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'];
  const line = (from, to, name, text) => {
    if (assTime(to) !== assTime(from) && to > from) out.push(`Dialogue: 0,${assTime(from)},${assTime(to)},${name},,0,0,0,,${text}`);
  };
  const sorted = blocks.filter((b) => String(b.text).trim()).slice().sort((a, b) => a.start - b.start);
  sorted.forEach((b, i) => {
    const prev = sorted[i - 1];
    if (subs) {
      if (lead) line(Math.max(0, b.start - LEAD, prev ? prev.end : 0), b.start, 'Script', FADED + assText(b.text));
      line(b.start, b.end, 'Script', assText(b.text));
    }
    if (ahead) {
      const from = prev ? Math.max(prev.start, Math.min(prev.end, b.start - ahead)) : 0;
      const next = `Next ${fmtTC(b.start, fps)}`;
      line(from, Math.min(b.start, Math.max(from, b.start - ahead)), 'Next', next);
      for (let k = ahead; k >= 1; k--) line(Math.max(from, b.start - k), b.start - k + 1, 'Next', `${next} · ${k}`);
    }
  });
  return out.join('\n') + '\n';
}

// The sound in stereo, as the server makes it (see ffmpeg/server.py). opts.crf: 26 for a
// narrator's smaller copy, with nothing burnt in; 20 otherwise. asidedata: a newer
// ffmpeg (8, not the server's 6.1) follows the mix levels in AC-3 and E-AC-3, which can make
// the dialogue quieter. Without them, it mixes as the server does.
export function burnCommand({ video, srt, out, opts, rate, track = 0 }) {
  return `ffmpeg -i ${quote(video)} -vf "${burnFilter(opts, rate, srt)}" -map 0:v:0 -map "0:a:${track}?" ` +
    `-c:v libx264 -preset veryfast -crf ${opts.crf === NARRATOR_CRF ? NARRATOR_CRF : 20} -af asidedata=mode=delete:type=DOWNMIX_INFO -ac 2 -c:a aac -b:a 192k -movflags +faststart ${quote(out)}`;
}
// A reviewer's video, to go with their spreadsheet: the timecode counts at the script's own
// rate, so both show the same times. mix: the readings are in it, in place of the video's
// sound. Small enough to send, as a narrator's copy is.
// original: the programme's own sound is a second track, to switch to.
export const reviewJob = ({ height, mix, original = false, fps }) =>
  ({ timecode: true, subs: false, height, mix, ...(original ? { original } : {}), rate: ffRate(fps), crf: NARRATOR_CRF });
// What a reviewer's player calls the two tracks. ffmpeg/server.py has the same names.
export const REVIEW_TRACKS = ['With description', 'Original sound'];
// The same with ffmpeg of one's own. mix, original: their file names, if it has them. pauses: for an
// extended video, whose filter goes in a file of its own, named filter. Returns { command,
// filter }, filter being that file's text, or ''.
export function reviewCommand({ video, mix, original, filter, out, opts, pauses = [], track = 0 }) {
  if (!mix) return { command: burnCommand({ video, out, opts, rate: opts.rate, track }), filter: '' };
  const picture = pauses.length ? `-filter_complex_script ${quote(filter)} -map "[v]"` : `-vf "${burnFilter(opts, opts.rate)}" -map 0:v:0`;
  // MP4 players read a track's name from handler_name. Only the first is on, or some play both.
  const second = original ? `-map 2:a:0 ${REVIEW_TRACKS.map((name, i) => `-metadata:s:a:${i} title="${name}" -metadata:s:a:${i} handler_name="${name}" -disposition:a:${i} ${i ? 0 : 'default'} `).join('')}` : '';
  return {
    command: `ffmpeg -i ${quote(video)} -i ${quote(mix)} ${original ? `-i ${quote(original)} ` : ''}${picture} -map 1:a:0 ${second}-c:v libx264 -preset veryfast -crf ${NARRATOR_CRF} ` +
      `-ac 2 -c:a aac -b:a 192k -movflags +faststart ${pauses.length ? '-shortest ' : ''}${quote(out)}`,
    filter: pauses.length ? holdFilter(pauses, opts.rate, burnFilter(opts, opts.rate, '', true)) : '',
  };
}
// A narrator's copy of the video: smaller, with nothing burnt in. See recdrive.js.
export const NARRATOR_CRF = 26;
export const narratorJob = (height) => ({ subs: false, timecode: false, height, crf: NARRATOR_CRF });
// A frame rate as ffmpeg writes it: 29.97 as 30000/1001.
export function ffRate(fps) {
  for (const n of [24, 30, 48, 60]) if (Math.abs(fps - n * 1000 / 1001) < 0.005) return `${n * 1000}/1001`;
  return Number.isInteger(fps) ? `${fps}/1` : `${Math.round(fps * 1000)}/1000`;
}
// The same rate as a number: 24000/1001 for 23.976, so a long video's timecode doesn't drift.
export function ffExact(fps) {
  const [n, d] = ffRate(fps).split('/').map(Number);
  return n / d;
}
// A file name safe to put in a filter as it is.
export const plainName = (name) => name.replace(/[^\w .-]/g, '_').replace(/^[.\s]+/, '') || 'script';

// What ffmpeg in Docker's status says about the narrator's smaller copy: true if it makes it,
// 'old' if it burns but was built before it could, false with no ffmpeg.
export function narratorCopyFrom(status) {
  if (!status?.burn) return false;
  return status.narrator ? true : 'old';
}
