// Compares speech to text models on your own clips, for deciding which Transcribe mode
// should offer. Each block of a finished script is cut from the video as the app cuts it, and
// heard by Whisper base.en and small.en on this computer, and large-v3 and gpt-transcribe on
// OpenRouter, the last with and without the project's names. The script you give is taken as
// right. It also checks large-v3's word timings, which Find dialogue uses.
// It writes a report with every mistake side by side. The app isn't changed.
//
// Needs ffmpeg, Docker (for the two on this computer) and an OpenRouter key with credit (for
// the others). It asks for the key, or reads OPENROUTER_API_KEY. The key is never saved.
// Before anything is sent, it says what goes, where and what it should cost, and asks.
//
// Usage: node scripts/compare-stt.mjs <video or audio> <script: .scribecue, .srt or .vtt> [options]
//   --names "Mara, Theo"  names to give gpt-transcribe, added to the project's own
//   --track 2             which audio track, from 1 (default: 1). Narration only is best
//   --blocks 40           how many blocks, spread through the script (default 40)
//   --timing-at 600       where the two minutes for the timings check start, in seconds
//                         (default: where there's most speech). --no-timing leaves it out
//   --local-only          only the two on this computer: nothing is sent
//   --online-only         only the two on OpenRouter: no Docker needed
//   --out report.md       where the report goes (default: compare-stt.md beside the script)
//   --yes                 don't ask before sending
import { execFile, spawnSync } from 'node:child_process';
import { Writable } from 'node:stream';
import { promisify } from 'node:util';
import { readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { cleanText, silent, toWav, RATE } from '../app/js/stt.js';
import { parseSubs } from '../app/js/formats.js';
import { fromProject } from '../app/js/project.js';
import { britishSpelling } from '../app/js/spelling.js';

const run = promisify(execFile);
const API = process.env.OPENROUTER_URL || 'https://openrouter.ai/api/v1/audio/transcriptions';
const CLIP_PAD = 0.2; // as blockAudio in app.js
const TIMING_SECS = 120; // as PART_ONLINE in heardlane.js
// Dearest price for each, in dollars an hour, December 2026.
export const MODELS = [
  { id: 'base.en', label: 'base.en', where: 'local' },
  { id: 'small.en', label: 'small.en', where: 'local' },
  { id: 'openai/whisper-large-v3', label: 'large-v3', where: 'online', hour: 0.111 },
  { id: 'openai/gpt-transcribe', label: 'gpt-transcribe', where: 'online', hour: 0.27 },
  { id: 'openai/gpt-transcribe', label: 'gpt-transcribe + names', where: 'online', hour: 0.27, names: true },
];

// ---------------------------------------------------------------- comparing

const NUMBERS = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
export const plain = (s) => String(s ?? '').replace(/<[^>]*>|\{[^}]*\}/g, ' ').replace(/\s+/g, ' ').trim();
// The words to compare: capitals, punctuation, British or American spelling, and "2" or "two"
// aren't mistakes.
export const wordsOf = (s) => (britishSpelling(plain(s)).normalize('NFC').toLowerCase().replace(/[’‘]/g, "'").match(/[\p{L}\p{N}]+(?:'[\p{L}]+)*/gu) || [])
  .map((w) => (/^\d+$/.test(w) && NUMBERS[+w]) || w);

// How `got` differs from `want`: { errors, steps }, the fewest words wrong, missing or added.
// Each step is [wanted word or null, heard word or null, their places].
export function align(want, got) {
  // Of ways with as few mistakes, the one with most words matched reads best: a match takes
  // a sliver off, too small to add up to a mistake.
  const sliver = 1 / (want.length + got.length + 2), pair = (i, j) => (want[i - 1] === got[j - 1] ? -sliver : 1);
  const d = Array.from({ length: want.length + 1 }, (_, i) => Array.from({ length: got.length + 1 }, (_, j) => i || j));
  for (let j = 0; j <= got.length; j++) d[0][j] = j;
  for (let i = 1; i <= want.length; i++) for (let j = 1; j <= got.length; j++) d[i][j] = Math.min(d[i - 1][j - 1] + pair(i, j), d[i - 1][j] + 1, d[i][j - 1] + 1);
  const steps = [];
  let i = want.length, j = got.length;
  while (i || j) {
    if (i && j && d[i][j] === d[i - 1][j - 1] + pair(i, j)) { i--; j--; steps.push([want[i], got[j], i, j]); }
    else if (i && d[i][j] === d[i - 1][j] + 1) { i--; steps.push([want[i], null, i, -1]); }
    else { j--; steps.push([null, got[j], -1, j]); }
  }
  steps.reverse();
  return { errors: steps.filter(([w, g]) => w !== g).length, steps };
}

// How many times the names are said in `want`, and how many of those are right in `got`.
export function namesRight(want, got, names) {
  const count = (list, name) => { let n = 0; for (let i = 0; i + name.length <= list.length; i++) if (name.every((w, k) => list[i + k] === w)) n++; return n; };
  let said = 0, right = 0;
  for (const name of names.map(wordsOf).filter((n) => n.length)) {
    const n = count(want, name);
    said += n;
    right += Math.min(n, count(got, name));
  }
  return { said, right };
}

// What was heard, with the wrong and extra words in bold, and missing ones struck through.
export const marked = (want, got) => align(want, got).steps
  .map(([w, g]) => (w === g ? g : g == null ? `~~${w}~~` : `**${g}**`)).join(' ') || '(nothing)';

// n of these, spread evenly from first to last.
export const spread = (list, n) => (list.length <= n ? list : n <= 1 ? list.slice(0, n) : Array.from({ length: n }, (_, i) => list[Math.round(i * (list.length - 1) / (n - 1))]));

// Names as keywords: tidy, once each, and without what gpt-transcribe turns down.
export const cleanNames = (list) => [...new Set(list.map((n) => plain(n).replace(/[<>]/g, '').slice(0, 100)).filter(Boolean))].slice(0, 1000);

// A block's audio, as blockAudio in app.js: a little either side, but not into its neighbours.
export function clipOf(blocks, i) {
  const c = blocks[i], prev = blocks[i - 1], next = blocks[i + 1];
  return {
    from: Math.max(0, c.start - CLIP_PAD, prev ? Math.min(c.start, prev.end) : 0),
    to: Math.min(c.end + CLIP_PAD, next ? Math.max(c.end, next.start) : Infinity),
  };
}

const sorted = (list) => [...list].sort((a, b) => a - b);
export const at = (list, share) => (list.length ? sorted(list)[Math.min(list.length - 1, Math.floor(list.length * share))] : NaN);

// How far apart two sets of word timings are, in seconds, over the words both heard.
export function timingGaps(a, b) {
  const one = (list) => list.flatMap((w) => { const t = wordsOf(w.text ?? w.word); return t.length === 1 && Number.isFinite(w.start) && Number.isFinite(w.end) ? [{ ...w, key: t[0] }] : []; });
  const x = one(a), y = one(b);
  const pairs = align(x.map((w) => w.key), y.map((w) => w.key)).steps.filter(([p, q]) => p != null && p === q);
  return { words: pairs.length, of: x.length, starts: pairs.map(([, , i, j]) => y[j].start - x[i].start), ends: pairs.map(([, , i, j]) => y[j].end - x[i].end) };
}

// ---------------------------------------------------------------- the script and its audio

async function readScript(file) {
  const text = await readFile(file, 'utf8');
  if (extname(file).toLowerCase() !== '.scribecue') return { blocks: parseSubs(text), names: [] };
  const p = fromProject(JSON.parse(text));
  return { blocks: p.blocks, names: [...(p.characters || []).map((c) => c.name), ...(p.words || [])] };
}

async function samples(file, track, from, to) {
  const { stdout } = await run('ffmpeg', ['-v', 'error', '-ss', String(from), '-t', String(to - from), '-i', file, '-map', `0:a:${track - 1}`,
    '-ac', '1', '-ar', String(RATE), '-f', 's16le', '-'], { encoding: 'buffer', maxBuffer: 1 << 28 });
  const pcm = new Int16Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + (stdout.length & ~1)));
  return Float32Array.from(pcm, (v) => v / 32768);
}

// ---------------------------------------------------------------- the models

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Starts one of the app's own Whisper containers with this model, reachable from here only.
async function startLocal(model) {
  const image = `scribecue-compare-${model}`, name = `${image}-${process.pid}`;
  console.log(`Getting ${model} ready (the first time, it's downloaded)…`);
  await run('docker', ['build', '-q', '--build-arg', `WHISPER_MODEL=${model}`, '-t', image, fileURLToPath(new URL('../whisper', import.meta.url))], { maxBuffer: 1 << 26 });
  await run('docker', ['run', '-d', '--rm', '--name', name, '-p', '127.0.0.1::5000', '--read-only', '--tmpfs', '/tmp', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges:true', image]);
  const stop = () => { spawnSync('docker', ['rm', '-f', name], { stdio: 'ignore' }); };
  process.on('exit', stop);
  const { stdout } = await run('docker', ['port', name, '5000/tcp']);
  const base = `http://127.0.0.1:${stdout.trim().split('\n')[0].split(':').at(-1)}`;
  for (let i = 0; ; i++) {
    if (await fetch(`${base}/status`).then((r) => r.ok, () => false)) break;
    if (i > 120) { stop(); throw new Error(`${model} didn't start`); }
    await sleep(500);
  }
  return { base, stop };
}
async function hearLocal(base, wav, timings = false) {
  const r = await fetch(`${base}/transcribe${timings ? '?timings=1' : ''}`, { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: wav });
  if (!r.ok) throw new Error(`Whisper answered ${r.status}`);
  return r.json();
}

class Refused extends Error {} // no use trying the rest
async function hearOnline(key, model, wav, { names = [], timings = false } = {}) {
  const body = new FormData();
  body.append('file', wav, 'clip.wav');
  body.append('model', model);
  body.append('language', 'en');
  body.append('response_format', timings ? 'verbose_json' : 'json');
  if (timings) for (const g of ['word', 'segment']) body.append('timestamp_granularities[]', g);
  for (const n of names) body.append('keyterms[]', n);
  for (let tries = 0; ; tries++) {
    const r = await fetch(API, { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body });
    if (r.ok) return r.json();
    const why = await r.json().then((j) => j.error?.message || '', () => '');
    if (r.status === 401 || r.status === 402) throw new Refused(`OpenRouter answered ${r.status}${why ? `: ${why}` : ''}`);
    if ((r.status !== 429 && r.status < 500) || tries >= 3) throw new Error(`OpenRouter answered ${r.status}${why ? `: ${why}` : ''}`);
    await sleep(1500 * 2 ** tries);
  }
}

// Every clip through one model, `side` at a time. A clip that fails is left out of its score.
async function hearAll(clips, side, hear) {
  const out = new Array(clips.length);
  let next = 0;
  await Promise.all(Array.from({ length: side }, async () => {
    while (next < clips.length) {
      const i = next++, t = performance.now();
      try {
        const j = clips[i].silent ? { text: '' } : await hear(clips[i].wav);
        out[i] = { text: cleanText(j.text), secs: (performance.now() - t) / 1000, cost: j.usage?.cost || 0 };
      } catch (e) {
        if (e instanceof Refused) throw e;
        out[i] = { failed: e.message };
      }
    }
  }));
  return out;
}

// ---------------------------------------------------------------- the report

export function score(clips, heard, names) {
  const s = { words: 0, errors: 0, perfect: 0, clips: 0, said: 0, right: 0, failed: 0, cost: 0, secs: [] };
  heard.forEach((h, i) => {
    if (h.failed) { s.failed++; return; }
    const want = wordsOf(clips[i].text), got = wordsOf(h.text), { errors } = align(want, got), n = namesRight(want, got, names);
    s.clips++; s.words += want.length; s.errors += errors; s.perfect += errors ? 0 : 1; s.said += n.said; s.right += n.right; s.cost += h.cost; s.secs.push(h.secs);
  });
  return s;
}
const pct = (n, of) => (of ? `${(100 * n / of).toFixed(1)}%` : '—');
const cell = (s) => String(s).replace(/\|/g, '\\|');
export function summary(results, clips, names) {
  return ['| Model | Words wrong | Blocks all right | Names right | Time a block | Cost |', '|---|---|---|---|---|---|',
    ...results.map(({ label, heard }) => {
      const s = score(clips, heard, names);
      return `| ${label}${s.failed ? ` (${s.failed} failed)` : ''} | ${pct(s.errors, s.words)} (${s.errors} of ${s.words}) | ${s.perfect} of ${s.clips} | ${s.said ? `${s.right} of ${s.said}` : '—'} | ${s.secs.length ? `${at(s.secs, 0.5).toFixed(1)} s` : '—'} | ${s.cost ? `$${s.cost.toFixed(4)}` : '—'} |`;
    })].join('\n');
}
export function details(results, clips) {
  return clips.map((c, i) => {
    const want = wordsOf(c.text);
    const wrong = results.filter(({ heard }) => heard[i].failed || align(want, wordsOf(heard[i].text)).errors);
    if (!wrong.length) return '';
    const right = results.filter((r) => !wrong.includes(r)).map((r) => r.label);
    return [`### Block ${c.n}, ${Math.floor(c.start / 60)}:${(c.start % 60).toFixed(1).padStart(4, '0')}`, '', `> ${plain(c.text)}`, '',
      ...wrong.map(({ label, heard }) => `- ${label}: ${heard[i].failed ? `failed (${heard[i].failed})` : cell(marked(want, wordsOf(heard[i].text)))}`),
      ...(right.length ? [`- All right: ${right.join(', ')}`] : []), ''].join('\n');
  }).filter(Boolean).join('\n');
}

// ---------------------------------------------------------------- running it

function options(args) {
  const o = { files: [], names: '', track: 1, blocks: 40, timing: true };
  for (let i = 0; i < args.length; i++) {
    const a = args[i], value = () => { if (args[i + 1] == null) throw new Error(`${a} needs a value`); return args[++i]; };
    const number = (min) => { const v = Number(value()); if (!(v >= min)) throw new Error(`${a} needs a number, ${min} or more`); return v; };
    if (a === '--names') o.names = value();
    else if (a === '--track') o.track = Math.floor(number(1));
    else if (a === '--blocks') o.blocks = Math.floor(number(1));
    else if (a === '--timing-at') o.timingAt = number(0);
    else if (a === '--no-timing') o.timing = false;
    else if (a === '--local-only') o.only = 'local';
    else if (a === '--online-only') o.only = 'online';
    else if (a === '--out') o.out = value();
    else if (a === '--yes') o.yes = true;
    else if (a.startsWith('--')) throw new Error(`There's no option ${a}`);
    else o.files.push(a);
  }
  if (o.files.length !== 2) throw new Error('Give a video or audio file, then its script. See the top of scripts/compare-stt.mjs');
  return o;
}

async function ask(question, hidden = false) {
  if (!process.stdin.isTTY) throw new Error(hidden ? 'Set OPENROUTER_API_KEY, or run this in a terminal to be asked for it' : 'Add --yes to send without being asked');
  if (hidden) process.stdout.write(question);
  // What's typed for a hidden answer is echoed to nowhere, not to the screen.
  const nowhere = new Writable({ write: (_, __, done) => done() });
  const rl = createInterface({ input: process.stdin, output: hidden ? nowhere : process.stdout, terminal: true });
  const answer = await rl.question(hidden ? '' : question);
  rl.close();
  if (hidden) process.stdout.write('\n');
  return answer.trim();
}

async function main() {
  const o = options(process.argv.slice(2)), [media, scriptFile] = o.files.map((f) => resolve(f));
  const script = await readScript(scriptFile);
  const blocks = script.blocks.filter((b) => b.end > b.start).sort((a, b) => a.start - b.start);
  const names = cleanNames([...script.names, ...o.names.split(',')]);
  const picked = spread(blocks.map((b, i) => i).filter((i) => wordsOf(blocks[i].text).length), o.blocks);
  if (!picked.length) throw new Error('The script has no blocks with text');
  const models = MODELS.filter((m) => (!o.only || m.where === o.only) && (!m.names || names.length));
  if (!names.length) console.log('No names: add some with --names to compare gpt-transcribe with them.');

  console.log(`Cutting ${picked.length} of ${blocks.length} blocks…`);
  const clips = [];
  for (const i of picked) {
    const { from, to } = clipOf(blocks, i), pcm = await samples(media, o.track, from, to);
    clips.push({ n: i + 1, start: blocks[i].start, text: blocks[i].text, secs: pcm.length / RATE, silent: silent(pcm), wav: toWav(pcm) });
  }
  const mute = clips.filter((c) => c.silent).length;
  if (mute) console.log(`${mute} of them ${mute === 1 ? 'is' : 'are'} silent in audio track ${o.track}. Is it the right track?`);
  const secs = clips.reduce((n, c) => n + c.secs, 0);

  // The two minutes with the most speech in the script, for the timings.
  let timing = null;
  if (o.timing) {
    const said = (t) => blocks.reduce((n, b) => n + Math.max(0, Math.min(b.end, t + TIMING_SECS) - Math.max(b.start, t)), 0);
    const from = o.timingAt ?? blocks.map((b) => Math.max(0, b.start - 1)).reduce((a, b) => (said(b) > said(a) ? b : a));
    const pcm = await samples(media, o.track, from, from + TIMING_SECS);
    timing = { from, secs: pcm.length / RATE, wav: toWav(pcm) };
  }

  const online = models.filter((m) => m.where === 'online');
  let key = '';
  if (online.length) {
    const most = online.reduce((n, m) => n + m.hour * secs / 3600, 0) + (timing ? 0.111 * timing.secs / 3600 : 0);
    console.log(`\nTo OpenRouter, and the companies that run the models: ${Math.round(secs)} s of audio from ${clips.length} blocks, ${online.length} times${timing ? `, and ${Math.round(timing.secs)} s once for the timings` : ''}${names.length ? `, with ${names.length} name${names.length === 1 ? '' : 's'}` : ''}.`);
    console.log(`It should cost up to about $${most.toFixed(3)}. Don't send a programme you mustn't share: use --local-only.`);
    if (!o.yes && !/^y(es)?$/i.test(await ask('Send it? (y/n) '))) { console.log('Nothing was sent.'); return; }
    key = process.env.OPENROUTER_API_KEY || await ask('OpenRouter key (it isn’t shown or saved): ', true);
    if (!key) throw new Error('It needs an OpenRouter key');
  }

  // The local ones take turns, so each has the computer to itself, while the others wait
  // on the network.
  const heard = new Map(), timed = {};
  const localRuns = (async () => {
    for (const m of models.filter((x) => x.where === 'local')) {
      const { base, stop } = await startLocal(m.id);
      try {
        await hearLocal(base, clips[0].wav); // the first is slower
        heard.set(m, await hearAll(clips, 1, (wav) => hearLocal(base, wav)));
        if (timing && m.id === 'small.en') timed.local = await hearLocal(base, timing.wav, true);
        console.log(`${m.label}: done`);
      } finally { stop(); }
    }
  })();
  const onlineRuns = (async () => {
    for (const m of online) {
      heard.set(m, await hearAll(clips, 3, (wav) => hearOnline(key, m.id, wav, { names: m.names ? names : [] })));
      console.log(`${m.label}: done`);
    }
    if (timing && online.length) timed.online = await hearOnline(key, 'openai/whisper-large-v3', timing.wav, { timings: true }).catch((e) => ({ failed: e.message }));
  })();
  const ends = await Promise.allSettled([localRuns, onlineRuns]);
  for (const e of ends) if (e.status === 'rejected') console.error(`Stopped: ${e.reason.stderr || e.reason.message}`);
  const results = models.filter((m) => heard.has(m)).map((m) => ({ label: m.label, heard: heard.get(m) }));
  if (!results.length) throw new Error('Nothing was compared');

  const table = summary(results, clips, names);
  let timings = '';
  if (timed.online?.failed) timings = `large-v3's timings failed: ${timed.online.failed}`;
  else if (timed.online && !timed.online.words?.length) timings = 'large-v3 gave no word timings, so Find dialogue would be rougher or fail.';
  else if (timed.online && timed.local) {
    const g = timingGaps(timed.local.words || [], timed.online.words), ms = (s) => `${Math.round(s * 1000)} ms`, abs = (l) => l.map(Math.abs);
    timings = g.words >= 10 ? `Over ${g.words} words both heard, from ${Math.round(timing.from)} s: large-v3's starts are ${ms(at(abs(g.starts), 0.5))} from small.en's for half the words, and within ${ms(at(abs(g.starts), 0.9))} for 9 in 10. Ends: ${ms(at(abs(g.ends), 0.5))} and ${ms(at(abs(g.ends), 0.9))}. Neither is exact, so check a few against the sound.`
      : 'large-v3 and small.en heard too few words in common to compare their timings. Try another place with --timing-at.';
  } else if (timed.online) timings = `large-v3 gave timings for ${timed.online.words.length} words. Run small.en too, to compare them.`;

  const out = resolve(o.out || join(dirname(scriptFile), 'compare-stt.md'));
  await writeFile(out, [`# Speech to text compared`, '', `${basename(media)}, audio track ${o.track}: ${clips.length} blocks, ${Math.round(secs)} s of audio. The script is taken as right.`, '', table, '',
    ...(timings ? ['## Word timings', '', timings, ''] : []),
    ...(names.length ? ['## Names given', '', names.join(', '), ''] : []),
    '## Mistakes', '', '**Bold** was heard wrong or added. ~~Struck through~~ was missed. Capitals, punctuation and British or American spelling aren’t counted.', '',
    details(results, clips) || 'None.', ''].join('\n'));
  console.log(`\n${table}\n${timings ? `\n${timings}\n` : ''}\nEvery mistake is in ${out}`);
  if (ends.some((e) => e.status === 'rejected')) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.on('SIGINT', () => process.exit(130)); // so the containers are stopped
  main().then(() => process.exit(), (e) => { console.error(e.stderr || e.message); process.exit(1); });
}
