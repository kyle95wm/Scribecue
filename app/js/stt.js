// Speech to text, for Transcribe mode: Whisper listens to the audio of each block you mark
// and fills in what the narrator says, ready to check. The timing stays yours.
//
// It runs on this computer: the web version downloads Whisper into the browser
// (whisper-worker.js), and the Docker version uses the optional Whisper container, under
// /stt/ on Scribecue's own server. Only marked blocks can go anywhere else, and only for
// someone who chooses OpenRouter and gives their own key (sttonline.js). Everything else that
// listens, such as checking takes, stays on this computer.
import { HOSTED } from './config.js';
import { browserName, knownIssues } from './browser.js';
import { britishSpelling, britishFor } from './spelling.js';
import { openSettings } from './settings.js';
import { BLOCK_CENTS_A_MINUTE, askOnline, blockRequest, costOf } from './sttonline.js';

const $ = (id) => document.getElementById(id);
const KEY = 'scribecue.stt';
export const RATE = 16000; // what Whisper takes

export const stt = {
  on: false, // fill in blocks as they're marked
  source: 'local', // what types marked blocks: 'local', or 'online' for OpenRouter
  engine: null, // 'web' | 'server' | null when there's none
  ready: false, // Whisper on this computer can transcribe now
  offered: null, // web: { model, bytes } the site offers
  model: '', // server: the container's model
  downloading: null, // web: { loaded, total }
  batch: null, // { done, total, stop, abort } while transcribing every empty block
};
try {
  const o = JSON.parse(localStorage.getItem(KEY)) || {};
  stt.on = !!o.on;
  if (o.source === 'online') stt.source = 'online';
} catch { /* ignore */ }
const online = () => stt.source === 'online';
// Whether marked blocks can be typed now, wherever that's done.
export const canFill = () => (online() ? !!hooks.key() : stt.ready);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ on: stt.on, ...(online() ? { source: 'online' } : {}) })); } catch { /* ignore */ } };
// Whisper writes American spelling; this is what goes in the block, in the English chosen
// in Settings, under Editing.
const spelled = (text) => (britishFor(hooks.language()) ? britishSpelling(text) : text);

// Whisper's own notes for what isn't speech, such as [BLANK_AUDIO] or (music), which are
// no use in a description.
// And a capital letter to start: a block's audio often begins partway through what Whisper
// takes for a sentence, so it writes "they speed off." for "They speed off."
export function cleanText(s) {
  return String(s || '')
    .replace(/\[[^\]]*\]|\((?:music|applause|laughter|silence|inaudible|blank_audio|no speech)[^)]*\)|[♪♫]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    // ...unless the word has capitals of its own, like iPhone.
    .replace(/^([^\p{L}\p{N}]*)(\p{Ll})(?=[\p{Ll}\p{M}'’-]*(?![\p{L}]))/u, (_, before, first) => before + first.toLocaleUpperCase());
}

// 16 kHz mono float samples as a 16-bit WAV file, for the container.
export function toWav(samples, rate = RATE) {
  const dv = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const str = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); dv.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, rate, true); dv.setUint32(28, rate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
  str(36, 'data'); dv.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) dv.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true);
  return new Blob([dv.buffer], { type: 'audio/wav' });
}

// The blocks to fill in: those with no text yet, in order.
export const emptyBlocks = (cues) => cues.filter((c) => !c.text.replace(/<[^>]*>|\{[^}]*\}/g, '').trim());

// ---------------------------------------------------------------- engines

let worker = null, askId = 0;
const asks = new Map();
function ask(op, data = {}, transfer = []) {
  if (!worker) {
    worker = new Worker(new URL('./whisper-worker.js', import.meta.url), { type: 'module' });
    worker.addEventListener('message', ({ data: m }) => {
      if (m.op === 'progress') { stt.downloading = m; render(); return; }
      const a = asks.get(m.id);
      if (!a) return;
      asks.delete(m.id);
      if (m.ok) a.resolve(m.result); else a.reject(new Error(m.error));
    });
    worker.addEventListener('error', () => {
      for (const a of asks.values()) a.reject(new Error('Whisper didn’t start'));
      asks.clear();
      worker = null;
    });
  }
  const id = ++askId;
  return new Promise((resolve, reject) => {
    asks.set(id, { resolve, reject });
    worker.postMessage({ id, op, ...data }, transfer);
  });
}

// Finds out what's available: in the web version, whether Whisper is downloaded; in
// Docker, whether the container is running.
export async function checkStt() {
  if (HOSTED) {
    try {
      const s = await ask('status');
      Object.assign(stt, { engine: s.offered || s.ready ? 'web' : null, offered: s.offered, ready: s.ready });
    } catch { Object.assign(stt, { engine: null, ready: false }); }
  } else {
    try {
      const r = await fetch('stt/status', { cache: 'no-store' });
      const s = r.ok ? await r.json() : null;
      Object.assign(stt, { engine: s ? 'server' : null, ready: !!s, model: s?.model || '' });
    } catch { Object.assign(stt, { engine: null, ready: false }); }
  }
  render();
  return stt.ready;
}

// Whether audio is too quiet to hold any words. Whisper makes some up for silence, such
// as "you", so it isn't asked. The threshold is about −50 dBFS, well under quiet speech.
export function silent(samples) {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return !samples.length || Math.sqrt(sum / samples.length) < 0.003;
}

// The text heard in a marked block's audio, on this computer or OpenRouter, as chosen.
// names: how the project spells its names, which only OpenRouter's model can use.
export async function transcribeMarked(samples, { names = [], signal } = {}) {
  if (!online()) return transcribe(samples);
  if (silent(samples)) return '';
  const j = await askOnline(blockRequest(toWav(samples), hooks.key(), names), { signal, where: 'Settings, under Transcribing' });
  return spelled(cleanText(j.text));
}

// The text Whisper hears in some audio (16 kHz mono), on this computer.
export async function transcribe(samples) {
  if (silent(samples)) return '';
  if (stt.engine === 'web') return spelled(cleanText(await ask('transcribe', { audio: samples }, [samples.buffer])));
  const r = await fetch('stt/transcribe', { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: toWav(samples) });
  if (!r.ok) throw new Error(r.status === 502 || r.status === 504 ? 'the Whisper container isn’t answering' : `Whisper answered ${r.status}`);
  return spelled(cleanText((await r.json()).text));
}

// What's said in some audio (16 kHz mono), with when: { segments, words }, either of which
// can be null, in seconds from the audio's start. Spelling is left to the caller.
export async function transcribeTimed(samples) {
  if (silent(samples)) return { segments: [], words: [] };
  if (stt.engine === 'web') return ask('timed', { audio: samples }, [samples.buffer]);
  const r = await fetch('stt/transcribe?timings=1', { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: toWav(samples) });
  if (!r.ok) throw new Error(r.status === 502 || r.status === 504 ? 'the Whisper container isn’t answering' : `Whisper answered ${r.status}`);
  const j = await r.json();
  if (!j.segments) throw new Error('the Whisper container needs updating. Run docker compose up -d --build');
  return { segments: j.segments, words: j.words };
}
export { spelled };

// Loads the model ahead of the first block, which would otherwise wait for it.
export function warmStt() {
  if (!online() && stt.engine === 'web' && stt.ready) ask('warm').catch(() => {});
}

const warmIfOn = () => { if (stt.on && hooks.transcribing()) warmStt(); };

async function download() {
  stt.downloading = { loaded: 0, total: stt.offered?.bytes || 0 };
  render();
  navigator.storage?.persist?.().catch(() => {}); // keep it when space runs low
  try {
    await ask('download');
    if (!online()) { stt.on = true; save(); }
    hooks.toast(online() ? 'Whisper downloaded' : hooks.recording() ? 'Whisper downloaded. Choose Check the words… under Takes' : 'Whisper downloaded. Blocks you mark with H now fill in by themselves');
  } catch (e) {
    hooks.toast(`Whisper didn’t download: ${e.message}`);
  }
  stt.downloading = null;
  await checkStt();
  warmStt();
}

async function remove() {
  if (!confirm('Remove Whisper from your browser? You can download it again later.')) return;
  await ask('remove').catch(() => {});
  await checkStt();
}

// ---------------------------------------------------------------- every empty block

// Fills in every block with no text, one at a time. hooks.batch does the work for each.
async function transcribeAll() {
  if (stt.batch) return;
  if (hooks.busy()) return hooks.toast('Another job is running. Wait for it to finish, or press Stop at the top');
  const todo = emptyBlocks(hooks.cues());
  if (!todo.length) return hooks.toast('Every block has text already');
  stt.batch = { done: 0, total: todo.length, filled: 0, stop: false, abort: new AbortController() };
  render();
  hooks.beforeBatch();
  try {
    for (const c of todo) {
      if (stt.batch.stop) break;
      if (await hooks.fill(c, stt.batch.abort.signal)) stt.batch.filled++;
      stt.batch.done++;
      render();
    }
    finished();
  } catch (e) {
    if (e.name === 'AbortError') finished();
    else hooks.toast(`Transcribing stopped: ${e.message}`);
  } finally {
    stt.batch = null;
    render();
  }
}
function finished() {
  const { filled, done, total } = stt.batch;
  hooks.toast(`${stt.batch.stop ? `Stopped after ${done} of ${total}. ` : ''}Filled in ${filled} block${filled === 1 ? '' : 's'}. Check them as you go; ⌘Z undoes it`);
}

// ---------------------------------------------------------------- the panel

const mb = (bytes) => `${Math.round(bytes / 1e6)} MB`;
// What it costs to fill these in: each block's length, with the little either side.
const costFor = (cues) => costOf(cues.reduce((n, c) => n + c.end - c.start + 0.4, 0), BLOCK_CENTS_A_MINUTE);
function render() {
  if (!$('sttDlg')?.open) return;
  const away = online();
  $('sttLocal').setAttribute('aria-pressed', String(!away));
  $('sttOnline').setAttribute('aria-pressed', String(away));
  for (const b of [$('sttLocal'), $('sttOnline')]) b.disabled = !!stt.batch;
  $('sttSourceNote').textContent = away
    ? `The audio of each block you mark goes to OpenRouter, and on to OpenAI, with the project’s names so they’re spelled right. An hour of narration costs about 27 cents.${hooks.key() ? '' : ' It needs your own OpenRouter key.'}`
    : 'Whisper runs on your computer, so the audio never leaves it.';
  $('sttKeyRow').hidden = !away;
  $('sttElse').hidden = $('sttElseNote').hidden = !away;
  // Setting up Whisper comes before filling in blocks, unless they don't need it for that.
  const here = $('sttHere'), fill = $('sttFill');
  if (away !== !!(fill.compareDocumentPosition(here) & Node.DOCUMENT_POSITION_FOLLOWING)) fill[away ? 'after' : 'before'](here);
  $('sttOn').checked = stt.on;
  $('sttOn').disabled = !canFill();
  const name = browserName(navigator.userAgent, navigator.userAgentData?.brands || []);
  $('sttBrowser').hidden = away || !knownIssues(name).some((t) => t.startsWith('speech to text'));
  $('sttBrowser').textContent = `In ${name}, the video’s sound can stutter or stop while blocks are transcribed. Speech to text works best in Chrome or Edge.`;
  $('sttWeb').hidden = !HOSTED;
  $('sttServer').hidden = HOSTED;
  if (HOSTED) {
    const d = stt.downloading;
    $('sttGet').hidden = stt.ready || !!d || !stt.offered;
    $('sttRemove').hidden = !stt.ready || !!d;
    $('sttBar').hidden = !d;
    if (d) $('sttBar').value = d.total ? d.loaded / d.total : 0;
    $('sttWebStatus').textContent = d ? `Downloading… ${mb(d.loaded)} of ${mb(d.total)}`
      : stt.ready ? 'Downloaded, and works offline'
        : stt.offered ? `${mb(stt.offered.bytes)} to download` : 'Not available offline until it’s downloaded';
  } else {
    $('sttServerStatus').textContent = stt.ready
      ? `The Whisper container is running, with the ${stt.model} model.`
      : 'The Whisper container isn’t running. To add it, put whisper in COMPOSE_PROFILES in your .env file and run docker compose up -d --build (see INSTALL.md).';
    $('sttServerStatus').classList.toggle('warnbox', !stt.ready && !away);
  }
  const b = stt.batch;
  $('sttAll').disabled = !canFill() || !!b;
  const cant = hooks.cantWhole();
  $('sttWhole').disabled = !canFill() || !!b || !!cant;
  $('sttWholeStatus').textContent = canFill() ? cant : '';
  $('sttAllStop').hidden = !b;
  $('sttAllBar').hidden = !b;
  if (b) $('sttAllBar').value = b.total ? b.done / b.total : 0;
  const empty = b || !canFill() ? [] : emptyBlocks(hooks.cues());
  $('sttAllStatus').textContent = b ? `${b.done} of ${b.total}` : canFill() ? `${empty.length} empty${away && empty.length ? `, ${costFor(empty)}` : ''}` : '';
}

export function openStt() {
  // Always, even when it's open: search results may be showing instead.
  $('sttDlg').showModal();
  $('sttKey').value = hooks.key();
  render();
  checkStt();
}

let hooks = { toast: () => {}, cues: () => [], fill: async () => false, beforeBatch: () => {}, changed: () => {}, transcribing: () => true, recording: () => false, language: () => 'en-us', busy: () => false, cantWhole: () => '', whole: () => {}, key: () => '', setKey: () => {}, keyUrl: '' };
export function initStt(h) {
  hooks = { ...hooks, ...h };
  const d = $('sttDlg');
  $('sttClose').addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  document.addEventListener('keydown', (e) => { if (d.open) e.stopPropagation(); }, true); // keep the editor's keys from firing behind it
  $('sttOn').addEventListener('change', () => { stt.on = $('sttOn').checked; save(); hooks.changed(); warmIfOn(); });
  const pick = (source) => {
    stt.source = source;
    save(); render(); hooks.changed(); warmIfOn();
    if (online() && !hooks.key()) $('sttKey').focus();
  };
  $('sttLocal').addEventListener('click', () => pick('local'));
  $('sttOnline').addEventListener('click', () => pick('online'));
  $('sttKeyGet').href = hooks.keyUrl;
  $('sttKey').addEventListener('input', () => { hooks.setKey($('sttKey').value.trim()); render(); hooks.changed(); });
  $('sttSpellingLink').addEventListener('click', () => { openSettings('editing'); $('setCheckLang').focus(); });
  $('sttGet').addEventListener('click', download);
  $('sttRemove').addEventListener('click', remove);
  $('sttWhole').addEventListener('click', () => hooks.whole());
  $('sttAll').addEventListener('click', transcribeAll);
  $('sttAllStop').addEventListener('click', () => { if (stt.batch) { stt.batch.stop = true; stt.batch.abort.abort(); } });
  checkStt().then(() => { warmIfOn(); hooks.changed(); });
}
