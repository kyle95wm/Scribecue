// The Check the words window: Whisper listens to a list of readings, and the ones with words
// missing are listed (see takewords.js). Record mode gives it takes; checking a narration
// gives it each block's part of the WAV. It only suggests, and never stops anything.
import { compareWords } from './takewords.js';

const $ = (id) => document.getElementById(id);
const el = { dlg: $('wordsDlg'), title: $('wordsTitle'), what: $('wordsWhat'), bar: $('wordsBar'), list: $('wordsList'), note: $('wordsNote'), go: $('wordsGo'), next: $('wordsNext'), cancel: $('wordsCancel') };
const s1 = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
// The window's job. See openWords for what's in it.
let job = null, rows = [];

const unheard = (j) => j.items.filter((x) => j.heard(x) == null);
// The readings to look at: [{ x, kind, missing, heard }], from the ones listened to.
export const wordsWrong = (items, heard) => items.flatMap((x) => {
  const h = heard(x);
  if (h == null) return [];
  const c = compareWords(x.line, h);
  return c.kind === 'ok' || x.fine?.() ? [] : [{ x, ...c, heard: h }];
});
const why = (r) => (r.kind === 'silent' ? 'Whisper heard no words'
  : r.kind === 'other' ? `It sounds like another line. Whisper heard “${r.heard.length > 160 ? `${r.heard.slice(0, 160)}…` : r.heard}”`
    : `Not heard: ${r.missing.map((m) => `“${m}”`).join(', ')}`);

// Opens the window. j:
//   items: [{ name, line, sound(), playing(), play(), stop(), go(), fine()?, act? }]: each
//     reading, with the words it should have, its sound for Whisper (16 kHz samples, a promise),
//     and act, a button of its own: { text, label, tip, on(r), press(r) }, r being its row
//   heard(item): what was heard before, or null. keep(item, text): keeps it. saved(): now and then.
//   listen(samples): asks Whisper. toast.
//   ask: the question to ask before listening, or null to start straight away.
//   later: what Cancel says then. next: { text, skip, run } for a button that carries on, as in
//     an export. also: a sentence to add to the results.
export function openWords(j) {
  if (el.dlg.open) return;
  job = { ...j, running: false, stop: false };
  el.dlg.showModal();
  if (!unheard(job).length) show(); else if (job.ask) ask(); else hear();
}
// Readings still to be read out of a file: the window opens first, with a bar.
// prepare(progress) gives what openWords takes, or null once there's nothing to check.
export async function prepareWords(text, prepare, stop) {
  if (el.dlg.open) return;
  const j = job = { running: true, stop: false, halt: stop };
  busy(text);
  el.dlg.showModal();
  let next;
  try { next = await prepare((f) => { if (job === j) el.bar.value = f; }); } catch (e) { if (job === j) { el.dlg.close(); throw e; } return; }
  if (job !== j) return next?.done?.();
  el.dlg.close();
  if (next) openWords(next);
}

function busy(text) {
  el.title.textContent = 'Check the words';
  el.what.textContent = text;
  el.bar.hidden = false; el.bar.value = 0;
  el.go.hidden = el.next.hidden = el.list.hidden = el.note.hidden = true;
  el.cancel.textContent = 'Stop';
}
function ask() {
  el.title.textContent = 'Check the words?';
  el.what.textContent = job.ask;
  el.note.textContent = 'It understands English, and runs on this computer. You can stop at any time.';
  el.note.hidden = false;
  el.bar.hidden = el.list.hidden = true;
  el.go.hidden = false;
  el.go.textContent = 'Check the words';
  el.next.hidden = !job.next;
  el.next.textContent = job.next?.skip || '';
  el.cancel.textContent = job.later || 'Cancel';
  el.go.focus();
}
async function hear() {
  const j = job, todo = unheard(j), t0 = performance.now();
  j.running = true; j.stop = false;
  busy('');
  el.cancel.focus();
  let done = 0;
  try {
    for (const x of todo) {
      // How long is left, once there's something to go by.
      const left = done >= 3 ? (performance.now() - t0) / done * (todo.length - done) / 1000 : 0;
      el.what.textContent = `Listening to ${j.noun || 'take'} ${done + 1} of ${todo.length}…${left > 60 ? ` About ${Math.ceil(left / 60)} minutes left.` : ''}`;
      const text = await j.listen(await x.sound());
      if (job !== j) break;
      j.keep(x, text);
      el.bar.value = ++done / todo.length;
      if (done % 10 === 0) j.saved?.();
      if (j.stop) break;
    }
  } catch (e) { if (job === j) j.toast(`Couldn’t check every ${j.noun || 'take'}: ${e.message}`); }
  j.running = false;
  j.saved?.();
  if (job === j && el.dlg.open) show();
}
function show() {
  const j = job, noun = j.noun || 'take', left = unheard(j).length, heard = j.items.length - left;
  rows = wordsWrong(j.items, j.heard);
  el.title.textContent = 'Check the words';
  el.bar.hidden = true;
  el.what.textContent = [
    left ? `Whisper has heard ${heard} of ${s1(j.items.length, noun)}.` : '', heard && j.also ? j.also : '',
    rows.length ? `${s1(rows.length, noun)} to look at:` : heard ? `No missing words found in ${s1(heard, noun)}.` : '',
  ].filter(Boolean).join(' ');
  el.list.hidden = !rows.length;
  el.list.replaceChildren(...rows.map((r) => {
    const { x } = r, li = document.createElement('li');
    li.innerHTML = '<span class="what"><strong></strong><span class="dim small"></span></span><button data-play></button><button>Go to</button>';
    li.querySelector('strong').textContent = x.name;
    li.querySelector('.small').textContent = why(r);
    const [play, go] = li.querySelectorAll('button');
    play.setAttribute('aria-label', `Play ${x.name}`);
    play.addEventListener('click', () => (x.playing() ? x.stop() : x.play()));
    go.setAttribute('aria-label', `Go to ${x.name}`);
    go.addEventListener('click', () => { el.dlg.close(); x.go(); });
    if (x.act) {
      const b = document.createElement('button');
      b.textContent = x.act.text;
      b.setAttribute('aria-label', x.act.label);
      b.setAttribute('aria-pressed', String(x.act.on(r)));
      b.dataset.tip = x.act.tip;
      b.addEventListener('click', () => { x.act.press(r); b.setAttribute('aria-pressed', String(x.act.on(r))); });
      li.append(b);
    }
    return li;
  }));
  el.note.textContent = 'Whisper can mishear, so play it before you ask for it, or record it, again.';
  el.note.hidden = !rows.length;
  el.go.hidden = !left;
  el.go.textContent = heard ? 'Check the rest' : 'Check the words';
  el.next.hidden = !j.next;
  if (j.next) el.next.textContent = rows.length ? `${j.next.text} anyway` : j.next.text;
  el.cancel.textContent = j.next ? 'Cancel' : 'Close';
  syncWords();
  (j.next ? el.next : el.cancel).focus();
}
// The Play buttons, to match what's playing.
export function syncWords() {
  if (el.dlg.open) el.list.querySelectorAll('button[data-play]').forEach((b, i) => { b.textContent = rows[i]?.x.playing() ? 'Stop' : 'Play'; });
}
el.go.addEventListener('click', () => { if (job && !job.running) hear(); });
el.next.addEventListener('click', () => { const run = job?.next?.run; el.dlg.close(); run?.(); });
el.cancel.addEventListener('click', () => {
  if (!job?.running || job.halt) return el.dlg.close();
  job.stop = true; // after the one it's listening to
  el.what.textContent = 'Stopping…';
});
el.dlg.addEventListener('close', () => {
  if (el.dlg.open) return; // opened again before this came
  const j = job;
  job = null;
  for (const r of rows) if (r.x.playing()) r.x.stop();
  rows = [];
  j?.halt?.();
  j?.done?.();
});

// 48 kHz samples as Whisper takes them, at 16 kHz.
export async function forWhisper(pcm, rate = 48000) {
  if (!pcm.length) return pcm;
  const ctx = new OfflineAudioContext(1, Math.ceil(pcm.length * 16000 / rate), 16000), b = ctx.createBuffer(1, pcm.length, rate), src = ctx.createBufferSource();
  b.copyToChannel(pcm, 0);
  src.buffer = b; src.connect(ctx.destination); src.start();
  return (await ctx.startRendering()).getChannelData(0);
}
