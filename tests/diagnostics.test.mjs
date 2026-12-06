import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, realpathSync } from 'node:fs';
import { createLog, describe, checkServices, SERVICES, watchErrors, spread, hideNames, report, pictureWatch, exposeReport, FREEZE_AFTER, MAX_LOG } from '../app/js/diagnostics.js';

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
  handlers.unhandledrejection({ reason: new TypeError('bad type') });
  w.console.error('Couldn’t read', new RangeError('too far'));
  w.console.warn({ a: 1 });
  assert.deepEqual(log.entries.map((e) => [e.kind, e.text]), [
    ['error', 'Boom (app.js:12)'],
    ['error', 'TypeError: bad type'],
    ['error', 'Couldn’t read RangeError: too far'],
    ['warning', '{"a":1}'],
  ]);
  assert.equal(seen.length, 2, 'the console still gets them');
  assert.equal(describe(null), 'null');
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
  assert.match(report({ now }), /none open[\s\S]*Jumps {8}none yet[\s\S]*Recent messages\n {2}/);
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

test('the diagnostics skill explains every row of the report, for Claude and Codex', () => {
  const skill = '.claude/skills/scribecue-diagnostics/SKILL.md';
  const text = readFileSync(skill, 'utf8');
  assert.match(text, /^---\nname: scribecue-diagnostics\ndescription: .+\n---\n/);
  assert.equal(realpathSync('.agents/skills/scribecue-diagnostics/SKILL.md'), realpathSync(skill));
  const code = readFileSync('app/js/diagnostics.js', 'utf8');
  const rows = [...code.matchAll(/row\('([^']+)'/g)].map((m) => m[1]);
  assert.ok(rows.length >= 15);
  for (const label of new Set(rows)) assert.ok(text.includes(`| **${label}** |`), `${label} is missing from the skill`);
  for (const section of ['App', 'Computer', 'Video', 'Services', 'Performance']) assert.ok(text.includes(`### ${section}\n`), section);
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
