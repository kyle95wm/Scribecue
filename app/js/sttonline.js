// Speech to text on OpenRouter, with the person's own key: the request that types a marked
// block, and the asking that finding dialogue shares (heardlane.js). Nothing here runs
// unless they choose OpenRouter over this computer.
import { failure } from './ai.js';

export const ONLINE_URL = 'https://openrouter.ai/api/v1/audio/transcriptions';
// OpenAI's gpt-transcribe, for marked blocks: it can be told how names are spelled. It
// doesn't say when words were said, so finding dialogue uses another. $0.27 an hour in
// December 2026.
export const BLOCK_MODEL = 'openai/gpt-transcribe';
export const BLOCK_CENTS_A_MINUTE = 0.45;
export const MAX_NAMES = 1000; // as many as the model takes

// What some seconds of audio cost, in words.
export function costOf(secs, centsAMinute) {
  const cents = (secs / 60) * centsAMinute;
  if (cents < 1) return 'less than a cent';
  if (cents < 100) return `up to about ${Math.round(cents)} cent${Math.round(cents) === 1 ? '' : 's'}`;
  return `up to about $${(cents / 100).toFixed(2)}`;
}

// A project's names, for the model to spell as written: its characters first, then the
// words its spelling check accepts. Once each, and without angle brackets, which it refuses.
export const namesFor = (characters = [], words = []) => [...new Set([...characters.map((c) => c.name), ...words]
  .map((n) => String(n ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 100)).filter(Boolean))].slice(0, MAX_NAMES);

export const keyHeaders = (key) => ({ Authorization: `Bearer ${key}`, 'X-Title': 'Scribecue' });

// A request to type what's said in one block's WAV.
export function blockRequest(wav, key, names = []) {
  const body = new FormData();
  body.append('file', new Blob([wav], { type: 'audio/wav' }), 'block.wav');
  body.append('model', BLOCK_MODEL);
  body.append('language', 'en');
  body.append('response_format', 'json');
  for (const n of names) body.append('keyterms[]', n);
  return { url: ONLINE_URL, init: { method: 'POST', headers: keyHeaders(key), body } };
}

const pause = (ms, signal) => new Promise((ok, no) => {
  const stop = () => { clearTimeout(t); no(new DOMException('Stopped', 'AbortError')); };
  const t = setTimeout(() => { signal?.removeEventListener('abort', stop); ok(); }, ms);
  signal?.addEventListener('abort', stop, { once: true });
});

// Asks, trying again a few times when it's busy. where: where the key is, for a message.
export async function askOnline({ url, init }, { signal, where, wait = 2000 } = {}) {
  for (let tries = 0; ; tries++) {
    signal?.throwIfAborted();
    let r;
    try { r = await fetch(url, { ...init, signal }); }
    catch (e) {
      if (e.name === 'AbortError') throw e;
      throw new Error('OpenRouter can’t be reached. Check your connection');
    }
    if (r.ok) return r.json();
    if ((r.status === 429 || r.status >= 500) && tries < 3) { await pause(wait * 2 ** tries, signal); continue; }
    if (r.status === 401) throw new Error(`OpenRouter didn’t accept the key. Check it in ${where}`);
    if (r.status === 402) throw new Error('there’s no credit left on your OpenRouter account');
    throw new Error((await failure('openrouter', r)).replace(/\.$/, ''));
  }
}
