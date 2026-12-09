import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, realpathSync } from 'node:fs';
import { createLog, describe, frames, track, updatesLine, voiceKind, checkServices, SERVICES, watchErrors, spread, hideNames, report, pictureWatch, exposeReport, FREEZE_AFTER, MAX_LOG } from '../app/js/diagnostics.js';

test('the log keeps the most recent entries, on one line each', () => {
  let t = 0;
  const log = createLog(3, () => ++t);
  for (const s of ['a', 'b\n  c', '', 'd', 'e']) log.add('message', s);
  assert.deepEqual(log.entries.map((e) => e.text), ['b c', 'd', 'e'], 'empty ones are skipped, the oldest go');
  log.add('error', 'x'.repeat(2000));
  assert.ok(log.entries.at(-1).text.length <= 500);
  assert.equal(MAX_LOG, 200);
});

test('errors, rejections and console errors and warnings are logged, and still reach the console', () => {
  const handlers = {}, seen = [];
  const w = {
    addEventListener: (type, fn) => { handlers[type] = fn; },
    console: { error: (...a) => seen.push(['error', ...a]), warn: (...a) => seen.push(['warn', ...a]), log() {} },
  };
  const log = createLog();
  watchErrors(log, w);
  handlers.error({ message: 'Boom', filename: 'http://x/js/app.js', lineno: 12 });
  handlers.error({ message: '' });
  handlers.unhandledrejection({ reason: Object.assign(new TypeError('bad type'), { stack: CHROME }) });
  w.console.error('Couldn’t read', Object.assign(new RangeError('too far'), { stack: '' }));
  w.console.warn({ a: 1 });
  handlers.error({ message: 'Uncaught Error: deep', filename: 'http://x/js/app.js', lineno: 1, error: { stack: FIREFOX } });
  const [boom, bad, read, warned, deep] = log.entries.map((e) => [e.kind, e.text]);
  assert.deepEqual([boom, bad, read, deep], [
    ['error', 'Boom (at app.js:12)'],
    ['error', 'TypeError: bad type (at tts.js:812 < app.js:4470 < app.js:4341 < app.js:9000)'],
    ['error', 'Couldn’t read RangeError: too far'],
    ['error', 'Uncaught Error: deep (at record.js:90 < app.js:7200)'],
  ], 'an error’s own stack says where, rather than the file it surfaced in');
  assert.equal(warned[0], 'warning');
  assert.match(warned[1], /^\{"a":1\} \(at diagnostics\.test\.mjs:\d+\)$/, 'a warning without an error says where it was logged');
  assert.equal(seen.length, 2, 'the console still gets them');
  assert.equal(describe(null), 'null');
});

const CHROME = `TypeError: bad type
    at speak (http://localhost:8484/js/tts.js:812:9)
    at http://localhost:8484/js/app.js:4470:30
    at asJob (http://localhost:8484/js/app.js:4341:22)
    at track (http://localhost:8484/js/diagnostics.js:66:23)
    at async HTMLButtonElement.<anonymous> (http://localhost:8484/js/app.js:9000:1)`;
const FIREFOX = `take@https://scribecue.example/js/record.js:90:5
@https://scribecue.example/js/app.js:7200:12`;

test('a stack gives up to four places, innermost first, without the address or the report’s own code', () => {
  assert.deepEqual(frames(CHROME), ['tts.js:812', 'app.js:4470', 'app.js:4341', 'app.js:9000']);
  assert.deepEqual(frames(FIREFOX), ['record.js:90', 'app.js:7200']);
  assert.deepEqual(frames(CHROME, 1), ['tts.js:812']);
  assert.deepEqual(frames(undefined), []);
  assert.deepEqual(frames('Error: no places here'), []);
  const long = Object.assign(new Error('x'.repeat(1000)), { stack: '' });
  assert.ok(describe(long).length <= 310, 'a long message is cut short');
});

test('an error that comes back takes one place, with how often and since when', () => {
  let t = 0;
  const log = createLog(5, () => (t += 1000));
  log.add('action', 'Open a project');
  for (let i = 0; i < 30; i++) { log.add('error', 'TypeError: x'); log.add('warning', 'slow'); }
  assert.deepEqual(log.entries.map((e) => [e.kind, e.text, e.count]), [
    ['action', 'Open a project', undefined],
    ['error', 'TypeError: x', 30],
    ['warning', 'slow', 30],
  ], 'what came before them stays');
  const err = log.entries[1];
  assert.equal(err.first, 2000);
  assert.equal(err.at, 60000);
  const text = report({ now: 61000, log: log.entries });
  assert.match(text, / {3}−0:01 {2}error {4}TypeError: x \(×30, first −0:59\)/);
  assert.match(text, /Recent activity, newest last/);
});

test('actions repeat only straight after themselves, so their order stays', () => {
  const log = createLog();
  for (const m of ['Write mode', 'Write mode', 'Record mode', 'Write mode']) log.add('action', m);
  assert.deepEqual(log.entries.map((e) => [e.text, e.count]), [['Write mode', 2], ['Record mode', undefined], ['Write mode', undefined]]);
});

test('a tracked action logs its start and how long it took, or how it failed', async () => {
  let t = 0;
  const clock = () => (t += 1500);
  const log = createLog();
  assert.equal(await track(log, 'Fit all speeds', async () => 7, clock), 7);
  const handlers = {};
  watchErrors(log, { addEventListener: (type, fn) => { handlers[type] = fn; } });
  const boom = Object.assign(new Error('no voice'), { stack: '' });
  await assert.rejects(track(log, 'Make all readings', async () => { throw boom; }, clock), boom);
  handlers.unhandledrejection({ reason: boom });
  assert.deepEqual(log.entries.map((e) => [e.kind, e.text]), [
    ['action', 'Fit all speeds'],
    ['action', 'Fit all speeds: ended after 1.5 s'],
    ['action', 'Make all readings'],
    ['error', 'Make all readings failed after 1.5 s: Error: no voice'],
  ], 'the failure is logged once, even when nothing catches it');
});

test('jump times show as typical and slowest', () => {
  assert.equal(spread([]), null);
  assert.deepEqual(spread([300, 2100, 400, 500]), { n: 4, typical: 400, slowest: 2100 });
});

// Plays from `from` to `to` a quarter second at a time, with no picture shown.
const playOn = (w, from, to) => { for (let t = from; t <= to; t += 0.25) w.playing(t); };

test('a picture that stays the same while the film plays on counts as frozen', () => {
  const w = pictureWatch();
  w.frame(10, 0);
  playOn(w, 10, 10 + FREEZE_AFTER - 0.5);
  assert.deepEqual(w.info(0), { jumps: [], waiting: 0, freezes: 0, longest: 0, frozen: false }, 'a short gap is not a freeze');
  playOn(w, 10 + FREEZE_AFTER - 0.25, 20);
  assert.equal(w.info(0).frozen, true, 'still frozen');
  assert.equal(w.info(0).freezes, 1);
  w.frame(20, 0);
  assert.deepEqual(w.info(0), { jumps: [], waiting: 0, freezes: 1, longest: 10, frozen: false }, 'a new picture ends it');
  w.playing(21);
  w.frame(21, 0);
  assert.equal(w.info(0).freezes, 1, 'pictures that keep coming are fine');
});

test('a busy page, a pause or a stall is not a frozen picture', () => {
  const w = pictureWatch();
  w.frame(0, 0);
  w.playing(9);
  w.frame(9, 0);
  assert.equal(w.info(0).freezes, 0, 'one long step: the page was busy');
  w.frame(10, 0);
  w.rest();
  w.playing(14);
  assert.equal(w.info(0).freezes, 0, 'time passed during a pause');
  for (let i = 0; i < 40; i++) w.playing(14);
  assert.equal(w.info(0).freezes, 0, 'the film itself stopped, so it is only waiting');
});

test('a jump ends when a picture from somewhere else shows', () => {
  const w = pictureWatch();
  w.frame(60, 0);
  w.jump(3540, 1000);
  assert.equal(w.jumping, true);
  w.frame(60.04, 1500);
  assert.equal(w.info(2000).waiting, 1000, 'a frame from before the jump');
  w.frame(3540, 3000);
  assert.deepEqual(w.info(3000).jumps, [2000]);
  assert.equal(w.jumping, false);
  w.jump(3540.04, 4000);
  assert.equal(w.jumping, false, 'a small step may land on the same frame');
  w.jump(100, 5000);
  w.jump(200, 6000);
  w.frame(200, 7000);
  assert.deepEqual(w.info(7000).jumps, [2000, 2000], 'a drag counts as one jump');
  w.jump(900, 8000);
  w.away();
  assert.equal(w.jumping, false, 'nothing shows out of sight');
  w.clear();
  assert.deepEqual(w.info(0).jumps, []);
});

test('a jump clears a freeze, and keeps it in the count', () => {
  const w = pictureWatch();
  w.frame(0, 0);
  playOn(w, 0, 5);
  w.jump(100, 0);
  playOn(w, 100, 101);
  const { freezes, longest, frozen } = w.info(0);
  assert.deepEqual({ freezes, longest, frozen }, { freezes: 1, longest: 5, frozen: false });
});

test('the report shows when pictures come, or that they stopped', () => {
  const base = { now: 0, app: {}, browser: {}, log: [] };
  assert.doesNotMatch(report(base), /Jump picture|Frozen video/, 'not without the browser’s help');
  const quiet = report({ ...base, picture: { jumps: [], waiting: 0, freezes: 0, longest: 0, frozen: false } });
  assert.match(quiet, /Jump picture {1}none yet/);
  assert.match(quiet, /Frozen video {1}none while playing/);
  const bad = report({ ...base, picture: { jumps: [200, 400, 3000], waiting: 41e3, freezes: 2, longest: 62, frozen: true } });
  assert.match(bad, /Jump picture {1}last 3: typical 400 ms, slowest 3\.0 s; not shown yet after 41 s/);
  assert.match(bad, /Frozen video {1}2 while playing, longest 62 s, frozen now/);
  assert.match(report({ ...base, picture: { jumps: [], waiting: 5e3, freezes: 0, longest: 0, frozen: false } }), /Jump picture {1}not shown yet after 5\.0 s/);
});

test('file names are left out unless asked for', () => {
  assert.equal(hideNames('Couldn’t open Alien.mkv or Alien.mkv', ['Alien.mkv', '', 'ab']), 'Couldn’t open ‹file› or ‹file›');
  assert.equal(hideNames('Press ? for shortcuts. Loaded short (1).mp4, short', ['short (1).mp4', 'short']),
    'Press ? for shortcuts. Loaded ‹file›, ‹file›', 'whole names only, the longest first');
  const now = new Date(2026, 10, 3, 14, 5).getTime();
  const info = {
    now, names: ['Alien Theatrical.mkv'],
    app: { version: '0.77.4', web: true, installed: true, mode: 'Write' },
    browser: { name: 'Chromium 131', platform: 'Linux', cores: 4, memory: 8, screen: '1920×1080', dpr: 1 },
    storage: { used: 1.2e9, quota: 50e9 },
    video: { name: 'Alien Theatrical.mkv', bytes: 4.2e9, duration: 6710, width: 1920, height: 1080, codec: 'H.264', fps: 23.976,
      decode: { smooth: true, powerEfficient: false }, audio: ['AAC'], frames: { total: 1000, dropped: 25 } },
    waveform: { ms: 99e3 },
    jumps: [400, 2100, 500, 40],
    longTasks: { count: 3, longest: 120.4, minutes: 5 },
    log: [{ at: now - 12e3, kind: 'message', text: 'Couldn’t open Alien Theatrical.mkv' }, { at: now - 3e3, kind: 'error', text: 'TypeError: x' }],
  };
  const text = report(info);
  assert.match(text, /Made 2026-11-03 14:05/);
  assert.match(text, /Version {6}0\.77\.4, web version, installed app/);
  assert.match(text, /Memory {7}8 GB or more/);
  assert.match(text, /Storage {6}1\.2 GB used of 50\.0 GB/);
  assert.match(text, /File {9}\(name left out\)/);
  assert.match(text, /Size {9}4\.2 GB, 1:51:50/);
  assert.match(text, /Picture {6}1920×1080, H\.264, 23\.976 fps/);
  assert.match(text, /Decoding {5}smooth, not power-efficient \(likely without the graphics chip\)/);
  assert.match(text, /Frames {7}975 shown, 25 dropped \(2\.5%\)/);
  assert.match(text, /Waveform {5}built in 99 s/);
  assert.match(text, /Jumps {8}last 4: typical 400 ms, slowest 2\.1 s/);
  assert.match(text, /Long tasks {3}3 in the last 5 min, longest 120 ms/);
  assert.match(text, / {3}−0:12 {2}message {2}Couldn’t open ‹file›/);
  assert.match(text, / {3}−0:03 {2}error {4}TypeError: x/);
  assert.ok(!text.includes('Alien'), 'no file name anywhere');
  assert.match(report(info, { names: true }), /File {9}Alien Theatrical\.mkv/);
  assert.match(report({ ...info, video: { ...info.video, decode: { supported: false } } }), /Decoding {5}this browser says it can’t/);
  assert.match(report({ now }), /none open[\s\S]*Jumps {8}none yet[\s\S]*Recent activity\n {2}/);
});

test('the report says when this copy is behind', () => {
  const now = Date.UTC(2026, 11, 6, 12);
  assert.equal(updatesLine({ web: true, ready: false, offline: 'kept' }, now), 'kept for offline use');
  assert.equal(updatesLine({ web: true, ready: true, offline: 'kept' }, now), 'a newer version is ready, not used yet; kept for offline use');
  assert.equal(updatesLine({ web: true, offline: 'other' }, now), 'the offline copy is from another version: reload');
  assert.equal(updatesLine({ web: true, offline: 'none' }, now), 'not kept for offline use yet');
  const docker = { web: false, check: 'on', latest: '0.143.0', at: now - 3 * 864e5, newer: true };
  assert.equal(updatesLine(docker, now), 'newest release 0.143.0, newer than this copy, checked 3 days ago');
  assert.equal(updatesLine({ ...docker, newer: false, at: now - 3600e3 }, now), 'newest release 0.143.0, checked today');
  assert.equal(updatesLine({ ...docker, at: now - 864e5 }, now), 'newest release 0.143.0, newer than this copy, checked yesterday');
  assert.equal(updatesLine({ ...docker, latest: null }, now), 'no check yet');
  assert.equal(updatesLine({ ...docker, latest: '0.142.1', newer: false, ahead: true, at: now - 3600e3 }, now),
    'this copy is newer than 0.142.1, which the last check found today');
  assert.equal(updatesLine({ web: false, check: 'off' }, now), 'update check off');
  assert.equal(updatesLine({ web: false, check: 'unasked' }, now), 'update check not set up');
  assert.match(report({ now, app: { version: '0.142.1' }, updates: docker }), /Updates {6}newest release 0\.143\.0, newer than this copy/);
  assert.doesNotMatch(report({ now }), /Updates/, 'older pages don’t say');
  const update = readFileSync(new URL('../app/js/update.js', import.meta.url), 'utf8');
  const state = update.slice(update.indexOf('export async function updateState'), update.indexOf('// Footer notice'));
  assert.doesNotMatch(state, /fetch\(/, 'it asks nothing new of GitHub');
});

test('the project shows as counts and kinds, never names or text', () => {
  assert.equal(voiceKind('piper:en_GB-alba-medium'), 'Piper');
  assert.equal(voiceKind('polly:neural:en-GB:Amy'), 'Amazon Polly');
  assert.equal(voiceKind('google:en-GB-Standard-A'), 'Google Cloud');
  assert.equal(voiceKind('kokoro:bf_emma'), 'Kokoro');
  assert.equal(voiceKind('Samantha'), 'the browser');
  assert.equal(voiceKind(undefined), 'the browser');
  const project = { blocks: 1500, withText: 1480, lastAt: 6662, comments: 3, bookmarks: 0, voices: { 'the browser': 80, Piper: 1400 },
    stt: 'Whisper in Docker, base.en', drive: 'connected, this project is in Drive', sharing: 'live link, reviewer' };
  const text = report({ now: 0, app: { mode: 'Write', open: 3723e3 }, project, memory: { used: 412e6, limit: 4.29e9 }, job: 'Fit speeds: 40%' });
  assert.match(text, /Open for {5}1:02:03/);
  assert.match(text, /\nProject\n/);
  assert.match(text, /Blocks {7}1,500, 1,480 with text, the last at 1:51:02/);
  assert.match(text, /Notes {8}3 comments, 0 bookmarks/);
  assert.match(text, /Voices {7}Piper \(1,400\), the browser \(80\)/, 'the most used first');
  assert.match(text, /Transcribing {1}Whisper in Docker, base\.en/);
  assert.doesNotMatch(text, /Kokoro {2}/, 'only in the web version');
  const web = report({ now: 0, app: { mode: 'Write', open: 0 }, project: { ...project, kokoro: 'in the browser, 5.6× real time' } });
  assert.match(web, /Kokoro {7}in the browser, 5\.6× real time\n {2}Transcribing/);
  assert.match(text, /Google Drive {1}connected, this project is in Drive/);
  assert.match(text, /Sharing {6}live link, reviewer/);
  assert.match(text, /Page memory {2}412 MB of 4\.3 GB/);
  assert.match(text, /Job now {6}Fit speeds: 40%/);
  const off = report({ now: 0, project: { ...project, blocks: 0, withText: 0, lastAt: 0, comments: 0, voices: null } });
  assert.match(off, /Blocks {7}none/);
  assert.match(report({ now: 0, project: { ...project, comments: 1, bookmarks: 1 } }), /Notes {8}1 comment, 1 bookmark\n/);
  assert.match(off, /Voices {7}text to speech off/);
  assert.doesNotMatch(off, /Notes|Page memory|Job now|Open for/, 'rows with nothing to say are left out');
  assert.doesNotMatch(report({ now: 0 }), /\nProject\n/, 'older pages send no project');
});

test('each Docker service is asked, and says what it is or why not', async () => {
  const asked = [];
  const answer = (status, body) => ({ ok: status < 300, status, json: async () => (typeof body === 'string' ? JSON.parse(body) : body) });
  let t = 0;
  const fetcher = async (path, { signal }) => {
    asked.push(path);
    await null;
    t = 40; // every service answers 40 ms after being asked
    if (path === 'tts/voices') return answer(200, { 'en_GB-alba-medium': {}, 'en_US-ryan-medium': {} });
    if (path === 'tts/kokoro/voices') return answer(502);
    if (path === 'stt/status') return new Promise((_, no) => signal.addEventListener('abort', () => no(new Error('aborted'))));
    return answer(200, { ffmpeg: '6.1.1', burn: true });
  };
  const found = await checkServices({ fetcher, wait: 30, clock: () => t });
  assert.deepEqual(asked, SERVICES.map(([, path]) => path), 'all four, at once');
  assert.deepEqual(found, [
    { name: 'Piper', state: 'on', detail: '2 voices', ms: 40 },
    { name: 'Kokoro', state: 'off' },
    { name: 'Whisper', state: 'slow', ms: 30 },
    { name: 'ffmpeg', state: 'on', detail: 'version 6.1.1', ms: 40 },
  ]);
  const broken = await checkServices({ fetcher: async (path) => (path === 'stt/status' ? answer(500) : path === 'ffmpeg/status' ? answer(200, 'not json') : Promise.reject(new TypeError('Failed to fetch'))), clock: () => 0 });
  assert.deepEqual(broken.map((v) => v.state), ['unreachable', 'unreachable', 'error', 'on']);
  assert.equal(broken[3].detail, 'an answer it couldn’t read');

  const text = report({ now: 0, services: [...found, { name: 'Whisper', state: 'error', status: 500, ms: 12 }, { name: 'Kokoro', state: 'unreachable' }] });
  assert.match(text, /\nServices\n/);
  assert.match(text, /Piper {8}2 voices, answered in 40 ms/);
  assert.match(text, /Kokoro {7}not running/);
  assert.match(text, /Whisper {6}no answer after 30 ms/);
  assert.match(text, /ffmpeg {7}version 6\.1\.1, answered in 40 ms/);
  assert.match(text, /Whisper {6}answered with error 500 in 12 ms/);
  assert.match(text, /Kokoro {7}couldn’t be reached/);
  assert.match(report({ now: 0, services: null }), /Services\n {15}none in the web version/);
  assert.doesNotMatch(report({ now: 0 }), /Services/, 'older pages don’t ask');
});

test('the audio shows the output, and the microphone as the last take used it', () => {
  const now = 600e3;
  const mic = { at: now - 65e3, rate: 44100, to: 48000, inLatency: 0.005, outLatency: 0.025, bluetooth: false,
    frames: { total: 2646000, delivered: 2645000, totalMs: 60000, deliveredMs: 59979 } };
  const text = report({ now, audio: { out: { rate: 48000, base: 0.0107 }, mic, sync: -40 } });
  assert.match(text, /\nAudio\n/);
  assert.match(text, /Sound out {4}48 kHz, base latency 11 ms/);
  assert.match(text, /Microphone {3}44\.1 kHz, converted to 48 kHz; delay in 5 ms, out 25 ms; last used −1:05/);
  assert.match(text, /Lost sound {3}21 ms of 60 s \(0\.04%\)/);
  assert.match(text, /Sync {9}−40 ms, set by hand/, 'with a real minus sign');
  const clean = report({ now, audio: { out: { rate: 44100, base: 0 }, mic: { ...mic, rate: 48000, bluetooth: true, frames: { ...mic.frames, deliveredMs: 60000 } }, sync: null } });
  assert.match(clean, /Sound out {4}44\.1 kHz\n/);
  assert.match(clean, /Microphone {3}48 kHz; delay in 5 ms, out 25 ms; output looks like Bluetooth; last used/);
  assert.match(clean, /Lost sound {3}none, in 60 s/);
  assert.match(clean, /Sync {9}the browser’s own figure/);
  assert.match(report({ now, audio: { out: null, mic: { ...mic, frames: null } } }), /Lost sound {3}this browser can’t say/);
  const none = report({ now, audio: { out: { rate: 48000 }, mic: null, sync: null } });
  assert.match(none, /Microphone {3}not used since the page opened/);
  assert.doesNotMatch(none, /Lost sound|Sync/, 'only once there’s something to say');
  assert.doesNotMatch(report({ now }), /\nAudio\n/, 'older pages don’t say');
  const rec = readFileSync(new URL('../app/js/record.js', import.meta.url), 'utf8');
  const kept = rec.slice(rec.indexOf('lastMic = {'), rec.indexOf('};', rec.indexOf('lastMic = {')));
  assert.doesNotMatch(kept, /label/, 'never the device’s name');
});

test('the diagnostics skill explains every row of the report, for Claude and Codex', () => {
  const skill = '.claude/skills/scribecue-diagnostics/SKILL.md';
  const text = readFileSync(skill, 'utf8');
  assert.match(text, /^---\nname: scribecue-diagnostics\ndescription: .+\n---\n/);
  assert.equal(realpathSync('.agents/skills/scribecue-diagnostics/SKILL.md'), realpathSync(skill));
  const code = readFileSync('app/js/diagnostics.js', 'utf8');
  const rows = [...code.matchAll(/row\('([^']+)'/g)].map((m) => m[1]);
  assert.ok(rows.length >= 15);
  for (const label of new Set(rows)) assert.ok(text.includes(`| **${label}** |`), `${label} is missing from the skill`);
  for (const section of ['App', 'Computer', 'Project', 'Video', 'Services', 'Audio', 'Performance']) assert.ok(text.includes(`### ${section}\n`), section);
  const form = readFileSync('.github/ISSUE_TEMPLATE/bug_report.yml', 'utf8');
  assert.match(form, /id: diagnostics\n\s+attributes:\n\s+label: Diagnostics\n[\s\S]*?render: text/);
  for (const heading of ['Diagnostics', 'What happened', 'What you expected', 'Steps to make it happen', 'Analysis']) {
    assert.ok(form.includes(`label: ${heading}\n`), `${heading} is missing from the bug form`);
    assert.ok(text.includes(`### ${heading}\n`), `${heading} is missing from the skill's draft`);
  }
});

test('copying the diagnostics says so on the button, not in the log', () => {
  const app = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8');
  const copy = app.slice(app.indexOf("$('diagCopy').addEventListener"), app.indexOf("$('diagSave').addEventListener"));
  assert.match(copy, /btn\.textContent = ok \? 'Copied'/);
  assert.match(copy, /'Couldn’t copy'/);
  assert.doesNotMatch(copy, /toast\(/);
});

test('a driven browser can read the report, without file names unless asked', async () => {
  const w = {};
  const info = { now: Date.UTC(2026, 10, 11, 12), names: ['secret-film.mp4'], log: [{ at: Date.UTC(2026, 10, 11, 12), kind: 'error', text: 'Couldn’t open secret-film.mp4' }] };
  exposeReport(async () => info, w);
  assert.equal(typeof w.scribecueDiagnostics, 'function');
  const plain = await w.scribecueDiagnostics();
  assert.match(plain, /^Scribecue diagnostics\n/);
  assert.doesNotMatch(plain, /secret-film/);
  assert.doesNotMatch(await w.scribecueDiagnostics({ names: 'yes' }), /secret-film/, 'only true keeps names');
  assert.match(await w.scribecueDiagnostics({ names: true }), /secret-film\.mp4/);
  assert.equal(await w.scribecueDiagnostics(), report(info));
  const app = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8');
  assert.match(app, /exposeReport\(diagnosticsInfo\)/);
  const skill = readFileSync('.claude/skills/scribecue-diagnostics/SKILL.md', 'utf8');
  assert.match(skill, /await scribecueDiagnostics\(\)/);
  assert.match(skill, /docker compose logs --timestamps/);
});
