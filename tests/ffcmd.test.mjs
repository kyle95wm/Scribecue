// The ffmpeg commands shown after a full mix export, for putting it in the video with
// ffmpeg of one's own. They should match what ffmpeg/server.py does in Docker.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ffmpegCommands, quote, CMD_VIDEOS, holdFilter, extendedCommand } from '../app/js/ffcmd.js';
import { narratorCopyFrom } from '../app/js/ffcmd.js';

const names = { mix: 'Film - full mix.wav', out: 'Film - with audio description.mp4' };

test('an extra track goes after the video’s own, and is marked as audio description', () => {
  const { add } = ffmpegCommands({ video: 'Film.mp4', ...names, tracks: 1 });
  assert.equal(add, "ffmpeg -i 'Film.mp4' -i 'Film - full mix.wav' -map 0:v -map 0:a? -map 1:a -map 0:s? -c copy " +
    '-c:a:1 aac -b:a:1 256k -metadata:s:a:1 title="Audio description" -disposition:a:1 visual_impaired+descriptions ' +
    "'Film - with audio description.mp4'");
  assert.match(ffmpegCommands({ video: 'Film.mp4', ...names, tracks: 3 }).add, /-c:a:3 aac .* -disposition:a:3 /);
  assert.match(ffmpegCommands({ video: 'Film.mp4', ...names, tracks: 0 }).add, /-c:a:0 aac .* -disposition:a:0 /);
});

test('in place of the sound, the mix is the only audio track', () => {
  const { replace } = ffmpegCommands({ video: 'Film.MOV', ...names, tracks: 2 });
  assert.match(replace, /-map 0:v -map 1:a -map 0:s\? -c copy -c:a:0 aac -b:a:0 256k -disposition:a:0 default /);
  assert.doesNotMatch(replace, /0:a/);
});

test('WebM gets Opus, MKV keeps its attachments, and other files get no commands', () => {
  assert.match(ffmpegCommands({ video: 'a.webm', ...names }).add, /-c:a:1 libopus -b:a:1 192k/);
  assert.match(ffmpegCommands({ video: 'a.mkv', ...names }).replace, /-map 0:s\? -map 0:t\?/);
  assert.equal(ffmpegCommands({ video: 'a.avi', ...names }), null);
  assert.equal(ffmpegCommands({ video: 'a.mp3', ...names }), null);
  assert.deepEqual(CMD_VIDEOS, ['mp4', 'm4v', 'mov', 'mkv', 'webm']);
});

test('names are quoted so the shell takes them as they are', () => {
  // On a Mac or Linux, single quotes: nothing is special inside them, ! included, which zsh and
  // bash take as a history command in double quotes.
  assert.equal(quote('Warped!_S01E01_Pilot!.mp4', false), "'Warped!_S01E01_Pilot!.mp4'");
  assert.equal(quote('My "big" $film`.mp4', false), `'My "big" $film\`.mp4'`);
  assert.equal(quote("Bob's film.mp4", false), `'Bob'\\''s film.mp4'`);
  // On Windows, double quotes, for the Command Prompt. Its file names can't hold one.
  assert.equal(quote('Warped!.mp4', true), '"Warped!.mp4"');
  assert.equal(quote('Plain name.mp4', true), '"Plain name.mp4"');
});

test('the filter that holds the picture adds up the pauses it has passed', () => {
  const f = holdFilter([{ at: 5, secs: 2.5 }, { at: 9.25, secs: 1 }]);
  assert.ok(f.startsWith('[0:v:0]setpts=PTS-STARTPTS+(gte(T\\,5.000000)*2.500000+gte(T\\,9.250000)*1.000000)/TB,'), f);
  assert.ok(f.endsWith('tpad=stop=-1:stop_mode=clone,format=yuv420p[v]\n'), f);
});

test('the extended video command uses the filter file and suits the container', () => {
  const c = extendedCommand({ video: 'a b.mp4', mix: 'mix.wav', filter: 'p.txt', out: 'out.mp4' });
  assert.ok(c.startsWith(`ffmpeg -i 'a b.mp4' -i 'mix.wav' -filter_complex_script 'p.txt' -map "[v]" -map 1:a -c:v libx264`), c);
  assert.match(extendedCommand({ video: 'a.webm', mix: 'm.wav', filter: 'p.txt', out: 'o.webm' }), /libvpx-vp9.*libopus/);
});

import { burnFilter, burnCommand, burnHeights, burnHeight, ffRate, plainName, narratorJob } from '../app/js/ffcmd.js';

test('burn in: smaller first, then the timecode, then the script, as the server does', () => {
  const vf = burnFilter({ subs: true, timecode: true, size: 'l', bg: 'none', pos: 'top', height: 720 }, '25/1', 'Film.srt');
  const order = ['scale=', 'drawtext=', 'subtitles=', 'format=yuv420p'].map((k) => vf.indexOf(k));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(!order.includes(-1));
  assert.match(vf, /timecode='00\\:00\\:00\\:00':rate=25\/1/);
  assert.match(vf, /filename='Film.srt'/);
  assert.match(vf, /FontSize=25/);
  assert.match(vf, /BorderStyle=1/);
  assert.match(vf, /Alignment=6/, 'the top centre, as force_style numbers it');
});

test('burn in: only what was asked for, and drop-frame timecode at 29.97 and 59.94', () => {
  assert.ok(!burnFilter({ timecode: true }, '25/1', 'x.srt').includes('subtitles='));
  assert.ok(!burnFilter({ subs: true }, '25/1', 'x.srt').includes('drawtext='));
  assert.ok(!burnFilter({ subs: true }, '25/1', 'x.srt').includes('scale='));
  assert.ok(!burnFilter({ subs: true, height: 0 }, '25/1', 'x.srt').includes('scale='));
  assert.ok(!burnFilter({ subs: true, height: 333 }, '25/1', 'x.srt').includes('scale='));
  assert.match(burnFilter({ timecode: true }, '30000/1001', 'x.srt'), /00\\;00/);
  assert.match(burnFilter({ timecode: true }, '60000/1001', 'x.srt'), /00\\;00/);
  assert.match(burnFilter({ timecode: true }, '24000/1001', 'x.srt'), /00\\:00'/);
});

test('burn in: the command quotes the names and the optional track, for zsh too', () => {
  const cmd = burnCommand({ video: 'My "film"!.mp4', srt: 'My _film_.srt', out: 'My film - subtitles.mp4', opts: { subs: true }, rate: '25/1', track: 1 });
  assert.match(cmd, /^ffmpeg -i 'My "film"!.mp4' -vf "/);
  assert.match(cmd, /-map "0:a:1\?"/);
  assert.match(cmd, /'My film - subtitles.mp4'$/);
  assert.ok(cmd.includes(' -af asidedata=mode=delete:type=DOWNMIX_INFO -ac 2 -c:a aac '), 'the sound in stereo, at the server’s levels in a newer ffmpeg too');
});

test('frame rates and names for a command', () => {
  assert.equal(ffRate(30000 / 1001), '30000/1001');
  assert.equal(ffRate(24000 / 1001), '24000/1001');
  assert.equal(ffRate(60000 / 1001), '60000/1001');
  assert.equal(ffRate(25), '25/1');
  assert.equal(ffRate(12.5), '12500/1000');
  assert.equal(plainName("Bob's film: part 1, [cut].srt"), 'Bob_s film_ part 1_ _cut_.srt');
  assert.equal(plainName('.hidden'), 'hidden');
});

import { readFileSync } from 'node:fs';
import { BURN_SIZES } from '../app/js/ffcmd.js';

test('the text over the video and the burnt-in script have the same proportions', () => {
  const css = readFileSync(new URL('../app/css/style.css', import.meta.url), 'utf8');
  const server = readFileSync(new URL('../ffmpeg/server.py', import.meta.url), 'utf8');
  assert.match(css, /--u: calc\(100cqh \/ 288\)/);
  assert.match(css, /bottom: calc\(50 \* var\(--u\)\)/);
  assert.match(css, /font: calc\(20 \* var\(--u\) \* var\(--sub-scale\)\)/);
  assert.match(css, /left: 3\.125%/); // 12 of 384
  for (const [k, scale] of [['s', 0.8], ['l', 1.25], ['xl', 1.5]]) {
    assert.match(css, new RegExp(`data-sub-size="${k}"\\] \\{ --sub-scale: ${scale}; \\}`));
    assert.equal(BURN_SIZES[k], 20 * scale);
    assert.match(server, new RegExp(`"${k}": ${20 * scale}`));
  }
  // How opaque each background is: CSS alpha, and the ASS alpha (00 opaque, FF clear).
  for (const [k, alpha, hex] of [['light', 0.45, '8C'], ['dark', 0.75, '40']]) {
    assert.ok(css.includes(`[data-sub-bg="${k}"] { --sub-bg: rgba(0, 0, 0, ${alpha}); }`), k);
    assert.equal(Math.round((1 - alpha) * 255).toString(16).toUpperCase(), hex);
    assert.match(server, new RegExp(`"${k}": "${hex}"`));
  }
});

test('burn in: each resolution is a most, so a smaller video is never made bigger', () => {
  for (const h of [480, 720, 1080]) {
    assert.ok(burnFilter({ subs: true, height: h }, '25/1', 'x.srt').startsWith(`scale=-2:min(${h}\\,trunc(ih/2)*2),`), h);
  }
});

test('burn in: only resolutions that make the video smaller are offered', () => {
  assert.deepEqual(burnHeights(2160), [0, 480, 720, 1080]);
  assert.deepEqual(burnHeights(1080), [0, 480, 720]);
  assert.deepEqual(burnHeights(720), [0, 480]);
  assert.deepEqual(burnHeights(480), [0]);
  assert.deepEqual(burnHeights(0), [0, 480, 720, 1080], 'not known yet: all of them');
  assert.equal(burnHeight(720, 1080), 720);
  assert.equal(burnHeight(1080, 1080), 0, 'the same size is the original');
  assert.equal(burnHeight(720, 576), 0);
});

test('a narrator’s copy is only smaller, as ffmpeg in Docker makes it', () => {
  const cmd = burnCommand({ video: 'Film.mov', out: 'Film - narrator.mp4', opts: narratorJob(720), rate: '25/1' });
  assert.match(cmd, /-vf "scale=-2:min\(720\\,trunc\(ih\/2\)\*2\),format=yuv420p"/);
  assert.match(cmd, / -crf 26 /);
  assert.match(cmd, / -b:a 192k /);
  assert.doesNotMatch(cmd, /subtitles|drawtext/);
  assert.match(burnCommand({ video: 'a.mp4', srt: 'a.srt', out: 'b.mp4', opts: { subs: true }, rate: '25/1' }), / -crf 20 /, 'a burnt-in copy is as before');
});

test('an ffmpeg built before the narrator’s copy is told apart from none', () => {
  assert.equal(narratorCopyFrom({ ffmpeg: '6.1.1', burn: true, narrator: true }), true);
  assert.equal(narratorCopyFrom({ ffmpeg: '6.1.1', burn: true }), 'old', 'an older ffmpeg in Docker');
  assert.equal(narratorCopyFrom({ ffmpeg: '6.1.1', burn: false }), false, 'no font for burning');
  assert.equal(narratorCopyFrom(null), false);
});

import { burnASS, assText, needsASS, needsSubs, scriptStyle } from '../app/js/ffcmd.js';

const LOOK = { size: 'm', bg: 'none', pos: 'bottom' };
const events = (ass, style) => ass.split('\n').filter((l) => l.startsWith(`Dialogue: 0,`) && l.includes(`,${style},`))
  .map((l) => { const [, from, to, , , , , , , ...text] = l.split(','); return [from, to, text.join(',')]; });

test('heads-up: only the early script or the countdown needs an ASS file', () => {
  assert.equal(needsASS({ subs: true }), false);
  assert.equal(needsASS({ subs: true, lead: true }), true);
  assert.equal(needsASS({ subs: false, lead: true }), false, 'no script, nothing early');
  assert.equal(needsASS({ ahead: 3 }), true);
  assert.equal(needsASS({ subs: true, ahead: 4 }), false);
  assert.equal(needsSubs({ ahead: 5 }), true);
  assert.equal(needsSubs({ timecode: true }), false);
});

test('heads-up: the burnt-in script is drawn from the ASS file, with no styles forced on it', () => {
  const vf = burnFilter({ subs: true, lead: true, timecode: true, ...LOOK }, '25/1', 'Film - script.ass');
  assert.match(vf, /subtitles=filename='Film - script\.ass',format=yuv420p$/);
  assert.match(burnFilter({ subs: true, ...LOOK }, '25/1', 'x.srt'), /force_style/);
});

test('heads-up: the script looks as without it, on the same 384 × 288 screen', () => {
  const ass = burnASS([{ start: 1, end: 2, text: 'A' }], { subs: true, lead: true, size: 'l', bg: 'dark', pos: 'top' });
  assert.match(ass, /PlayResX: 384\nPlayResY: 288/);
  const style = ass.split('\n').find((l) => l.startsWith('Style: Script,'));
  const forced = Object.fromEntries(scriptStyle({ size: 'l', bg: 'dark', pos: 'top' }).map((kv) => kv.split('=')));
  for (const k of ['FontSize', 'OutlineColour', 'BorderStyle', 'Alignment', 'MarginV']) assert.ok(style.includes(`,${forced[k]},`), k);
});

test('heads-up: a block shows faded up to 3 s early, but never over the block before it', () => {
  const ass = burnASS([
    { start: 10, end: 12, text: 'First' },
    { start: 13, end: 15, text: 'Close behind' }, // 1 s after: faded for that second
    { start: 15, end: 16, text: 'Back to back' }, // no gap: no fade
    { start: 1.5, end: 3, text: 'Near the start' }, // not before 0
  ], { subs: true, lead: true });
  assert.deepEqual(events(ass, 'Script'), [
    ['0:00:00.00', '0:00:01.50', '{\\alpha&H80&}Near the start'],
    ['0:00:01.50', '0:00:03.00', 'Near the start'],
    ['0:00:07.00', '0:00:10.00', '{\\alpha&H80&}First'],
    ['0:00:10.00', '0:00:12.00', 'First'],
    ['0:00:12.00', '0:00:13.00', '{\\alpha&H80&}Close behind'],
    ['0:00:13.00', '0:00:15.00', 'Close behind'],
    ['0:00:15.00', '0:00:16.00', 'Back to back'],
  ]);
  assert.equal(events(burnASS([{ start: 5, end: 6, text: 'A' }], { subs: true }), 'Script').length, 1, 'off: no faded copy');
});

test('heads-up: the next block’s timecode between blocks, then a countdown, even over a block', () => {
  const ass = burnASS([
    { start: 2, end: 4, text: 'A' },
    { start: 12, end: 14, text: 'B' },
    { start: 14.5, end: 15, text: 'C' }, // half a second after: the countdown starts during B
  ], { subs: false, ahead: 3 }, 25);
  assert.deepEqual(events(ass, 'Next'), [
    ['0:00:00.00', '0:00:01.00', 'Next 00:00:02:00 · 2'],
    ['0:00:01.00', '0:00:02.00', 'Next 00:00:02:00 · 1'],
    ['0:00:04.00', '0:00:09.00', 'Next 00:00:12:00'],
    ['0:00:09.00', '0:00:10.00', 'Next 00:00:12:00 · 3'],
    ['0:00:10.00', '0:00:11.00', 'Next 00:00:12:00 · 2'],
    ['0:00:11.00', '0:00:12.00', 'Next 00:00:12:00 · 1'],
    ['0:00:12.00', '0:00:12.50', 'Next 00:00:14:12 · 3'],
    ['0:00:12.50', '0:00:13.50', 'Next 00:00:14:12 · 2'],
    ['0:00:13.50', '0:00:14.50', 'Next 00:00:14:12 · 1'],
  ]);
  assert.equal(events(ass, 'Script').length, 0, 'without the script, only the corner');
  assert.match(burnASS([{ start: 60, end: 61, text: 'A' }], { ahead: 5 }, 30000 / 1001), /Next 00:00:59;28 · 1/, 'drop-frame, as the burnt-in timecode');
});

test('heads-up: block text keeps italics and line breaks, and can’t be read as ASS codes', () => {
  assert.equal(assText('He <i>runs</i>\nfast'), 'He {\\i1}runs{\\i0}\\Nfast');
  assert.equal(assText('{\\pos(0,0)} a\\Nb'), '(\\\u2060pos(0,0)) a\\\u2060Nb');
});

import { reviewJob, reviewCommand, REVIEW_TRACKS } from '../app/js/ffcmd.js';
const review = (o = {}) => reviewJob({ height: 720, mix: true, fps: 30000 / 1001, ...o });

test('a reviewer’s video counts its timecode at the script’s rate', () => {
  assert.equal(review().rate, '30000/1001');
  const vf = burnFilter(review(), '30000/1001');
  assert.match(vf, /^fps=fps=30000\/1001:start_time=0,scale=/, 'before anything is drawn');
  assert.match(vf, /00\\;00':rate=30000\/1001/);
  assert.doesNotMatch(vf, /subtitles=/, 'the script stays in the spreadsheet');
});

test('a reviewer’s video has the mix in place of the video’s sound', () => {
  const { command, filter } = reviewCommand({ video: 'Film.mov', mix: 'Film QC mix.wav', filter: 'f.txt', out: 'Film QC video.mp4', opts: review() });
  assert.match(command, /-i 'Film.mov' -i 'Film QC mix.wav' -vf "/);
  assert.match(command, /-map 0:v:0 -map 1:a:0 /);
  assert.ok(!command.includes('-shortest'));
  assert.equal(filter, '');
});

test('the original sound is a second track, off until it’s chosen', () => {
  assert.ok(!('original' in review()), 'an older ffmpeg takes the rest');
  assert.equal(review({ original: true }).original, true);
  for (const pauses of [[], [{ at: 5, secs: 2 }]]) {
    const { command } = reviewCommand({ video: 'Film.mov', mix: 'm.wav', original: 'o.wav', filter: 'f.txt', out: 'v.mp4', opts: review({ original: true }), pauses });
    assert.match(command, /-i 'm.wav' -i 'o.wav' /);
    assert.match(command, /-map 1:a:0 -map 2:a:0 /);
    assert.match(command, /-disposition:a:0 default .*-disposition:a:1 0 /);
    for (const [i, t] of REVIEW_TRACKS.entries()) assert.ok(command.includes(`-metadata:s:a:${i} handler_name="${t}"`));
  }
  const server = readFileSync(new URL('../ffmpeg/server.py', import.meta.url), 'utf8');
  assert.ok(server.includes(`REVIEW_TRACKS = (${REVIEW_TRACKS.map((t) => `"${t}"`).join(', ')})`), 'Docker names them the same');
});

test('without the readings it keeps the video’s own sound', () => {
  const { command } = reviewCommand({ video: 'Film.mov', mix: null, out: 'o.mp4', opts: review({ mix: false }), track: 1 });
  assert.match(command, /-map "0:a:1\?"/);
  assert.match(command, /fps=fps=30000/);
});

test('an extended one stops first, then draws, so the timecode runs through the stops', () => {
  const { command, filter } = reviewCommand({ video: 'Film.mov', mix: 'm.wav', filter: 'f.txt', out: 'o.mp4', opts: review(), pauses: [{ at: 5, secs: 2 }] });
  assert.match(command, /-filter_complex_script 'f.txt' -map "\[v\]" -map 1:a:0 .*-shortest/);
  const at = ['setpts=', 'fps=fps=30000/1001', 'tpad=', 'scale=', 'drawtext=', '[v]'].map((k) => filter.indexOf(k));
  assert.ok(at.every((n, i) => n > (at[i - 1] ?? 0)), String(at));
  assert.equal(filter.match(/fps=fps=/g).length, 1);
  assert.match(holdFilter([{ at: 5, secs: 2 }]), /fps=fps=source_fps:start_time=0,tpad=stop=-1:stop_mode=clone,format=yuv420p\[v\]/, 'an extended video is as before');
});
