// Checks a take's words against the script: what Whisper heard, beside the block's text, to
// find words that were never read. Whisper mishears names and odd words, so a word that's
// only different isn't reported. Only words with nothing in their place are. No DOM here.
import { heardSpeech } from './aiscript.js';
import { britishSpelling } from './spelling.js';

const MISSING_MIN = 2; // this many words in a row are reported, or a whole sentence
const OTHER_SHARE = 0.35; // fewer of the script's words heard than this: another line

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const under100 = (n) => (n < 20 ? [ONES[n]] : [TENS[Math.floor(n / 10) - 2], ...(n % 10 ? [ONES[n % 10]] : [])]);
// A number as it's read: 42 is "forty two", 1984 "nineteen eighty four".
function numberWords(s) {
  const n = +s;
  if (s.length > 4 || (s.length > 1 && s[0] === '0')) return [...s].map((d) => ONES[+d]);
  if (n < 100) return under100(n);
  if (n >= 1100 && n < 2000 && n % 100) return [...under100(Math.floor(n / 100)), ...(n % 100 < 10 ? ['oh'] : []), ...under100(n % 100)];
  if (n >= 1000) return [ONES[Math.floor(n / 1000)], 'thousand', ...(n % 1000 ? numberWords(String(n % 1000)) : [])];
  return [ONES[Math.floor(n / 100)], 'hundred', ...(n % 100 ? under100(n % 100) : [])];
}

// The script as it's read: no formatting, and no [notes], which may not be read out.
const readable = (text) => String(text || '').replace(/<[^>]*>|\{[^}]*\}|\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();

// [{ w, at, end, s }]: each word as it's compared, where it is in the text, and its sentence.
function wordsOf(text) {
  const out = [];
  let s = 0, last = 0;
  for (const m of text.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*|&/gu)) {
    if (out.length && /[.!?…]["”’)]*\s/.test(text.slice(last, m.index))) s++;
    last = m.index + m[0].length;
    const w = m[0] === '&' ? 'and' : britishSpelling(m[0].toLowerCase().replace(/’/g, "'")).replace(/'/g, '');
    for (const x of /^\d+$/.test(w) ? numberWords(w) : [w]) out.push({ w: x, at: m.index, end: last, s });
  }
  return out;
}
// "living room" and "livingroom" are the same words.
function joined(list, others) {
  const whole = new Set(others.map((x) => x.w)), out = [];
  for (let i = 0; i < list.length; i++) {
    const a = list[i], b = list[i + 1];
    if (b && !whole.has(a.w) && a.s === b.s && whole.has(a.w + b.w)) { out.push({ ...a, w: a.w + b.w, end: b.end }); i++; } else out.push(a);
  }
  return out;
}

function editDistance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length];
}
const alike = (a, b) => {
  if (a === b) return true;
  const n = Math.max(a.length, b.length);
  return n >= 4 && Math.abs(a.length - b.length) <= n / 3 && editDistance(a, b) <= Math.floor(n / 3);
};

// Lines the two up, word by word: [script index or -1, heard index or -1, the same?]. Starting
// a gap costs more than carrying one on, so words left out stay together as one gap.
function align(a, b) {
  const OPEN = 0.6, n = a.length, m = b.length, W = m + 1;
  // For each place, the cheapest way there ending in a pair (0), a script word alone (1) or
  // a heard word alone (2).
  const cost = [0, 1, 2].map(() => new Float64Array((n + 1) * W).fill(Infinity)), from = [0, 1, 2].map(() => new Uint8Array((n + 1) * W));
  cost[0][0] = 0;
  const put = (k, at, prev, add) => {
    for (let p = 0; p < 3; p++) {
      const c = cost[p][prev] + add(p);
      if (c < cost[k][at]) { cost[k][at] = c; from[k][at] = p; }
    }
  };
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const at = i * W + j;
    if (i && j) { const c = a[i - 1].w === b[j - 1].w ? 0 : alike(a[i - 1].w, b[j - 1].w) ? 0.3 : 1.1; put(0, at, at - W - 1, () => c); }
    if (i) put(1, at, at - W, (p) => (p === 1 ? 1 : 1 + OPEN));
    if (j) put(2, at, at - 1, (p) => (p === 2 ? 1 : 1 + OPEN));
  }
  const out = [];
  let i = n, j = m, k = [0, 1, 2].reduce((x, y) => (cost[y][n * W + m] < cost[x][n * W + m] ? y : x));
  while (i || j) {
    const p = from[k][i * W + j];
    out.push(k === 0 ? [i - 1, j - 1, alike(a[i - 1].w, b[j - 1].w)] : k === 1 ? [i - 1, -1, false] : [-1, j - 1, false]);
    if (k !== 2) i--;
    if (k !== 1) j--;
    k = p;
  }
  return out.reverse();
}

// What a take may have wrong: { kind, missing }. kind: 'ok', 'silent' (no words heard),
// 'other' (it sounds like another line) or 'missing', with the script's words that weren't
// heard in missing, as they're written. script: the block's text, or the alt's.
export function compareWords(script, heard) {
  const text = readable(script);
  let a = wordsOf(text), b = wordsOf(String(heard || ''));
  if (!a.length) return { kind: 'ok', missing: [] };
  // Whisper makes up a few words for silence, unless the script has just those.
  if (!b.length || (!heardSpeech(heard) && !b.every((x) => a.some((y) => y.w === x.w)))) return { kind: 'silent', missing: [] };
  [a, b] = [joined(a, b), joined(b, a)];
  const pairs = align(a, b), same = pairs.filter((p) => p[2]).length;
  if (a.length >= 4 && b.length >= 3 && same / Math.min(a.length, b.length) < OTHER_SHARE) return { kind: 'other', missing: [] };
  const missing = [];
  let gap = [], extra = 0;
  const close = () => {
    let from = gap[0], to = gap[gap.length - 1];
    const none = gap.length - extra, n = gap.length;
    gap = []; extra = 0;
    if (none < 1) return;
    // "The man sits. [The] dog runs": the same gap, moved to where a sentence starts.
    const starts = (i) => i === 0 || a[i].s !== a[i - 1].s;
    if (!starts(from)) for (let k = 1; k < n && from - k >= 0 && a[from - k].w === a[to - k + 1].w; k++) if (starts(from - k)) { from -= k; to -= k; break; }
    const whole = starts(from) && (to === a.length - 1 || starts(to + 1));
    if (none < MISSING_MIN && !whole) return;
    const tail = text.slice(a[to].end).match(/^[.!?…,;:"”’)]+/)?.[0] || '';
    missing.push(text.slice(a[from].at, a[to].end) + tail.replace(/[,;:]+$/, ''));
  };
  for (const [i, j, ok] of pairs) {
    if (ok) { close(); continue; }
    if (i >= 0) gap.push(i);
    if (j >= 0) extra++;
  }
  close();
  return { kind: missing.length ? 'missing' : 'ok', missing };
}
