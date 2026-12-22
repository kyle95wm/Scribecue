// "Sounds like" words for every project: how text to speech says names and terms, whatever
// project they're in. Kept in this browser, and backed up and synced with the settings. A
// block's own sounds-like word wins over the same word here. A project carries only the ones
// its script uses (usedSay), so others hear them too without getting the whole list.

const KEY = 'scribecue.say';
export const MAX_EVERY = 500;

const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Finds any of these words or phrases, as whole words in any case.
export const sayPattern = (words) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.map(reEsc).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
const low = (w) => w.toLocaleLowerCase();

// A list of [[written, said], …] made safe to use: a word is in it once, the last one kept.
export function cleanEvery(list) {
  const out = new Map();
  for (const p of Array.isArray(list) ? list : []) {
    if (!Array.isArray(p) || typeof p[0] !== 'string' || typeof p[1] !== 'string') continue;
    const [w, s] = p.map((x) => x.replace(/\s+/g, ' ').trim().slice(0, 200));
    if (w && s) out.set(low(w), [w, s]);
  }
  return [...out.values()].slice(0, MAX_EVERY);
}

// One search for the whole list, kept with it: this runs for every block, often.
const finders = new WeakMap();
function finder(list) {
  let f = finders.get(list);
  if (!f) {
    const words = list.map(([w]) => w).sort((a, b) => b.length - a.length); // "New York" before "York"
    finders.set(list, f = { re: sayPattern(words), by: new Map(list.map((p) => [low(p[0]), p])) });
  }
  return f;
}
// The words of the list in this text, in the order they're listed.
export function everyIn(text, list) {
  if (!list?.length || !text) return [];
  const { re, by } = finder(list), found = new Set();
  for (const m of text.match(re) || []) { const p = by.get(low(m)); if (p) found.add(p); }
  return found.size ? list.filter((p) => found.has(p)) : [];
}
// How a block's words are said: its own, then the list's it doesn't have.
export function blockSay(text, own, list) {
  const found = everyIn(text, list);
  if (!found.length) return own || [];
  const mine = new Set((own || []).map(([w]) => low(w)));
  return [...found.filter(([w]) => !mine.has(low(w))), ...(own || [])];
}
// The words of the list that these blocks use.
export function usedSay(list, blocks) {
  if (!list?.length) return [];
  const used = new Set();
  for (const b of blocks) for (const p of everyIn(b.text, list)) used.add(p);
  return list.filter((p) => used.has(p));
}
// The list after its words `shown` in a window were left as `kept`: those gone are taken out,
// and the rest added, or changed where they are.
export function editEvery(list, shown, kept) {
  const stay = new Set(kept.map(([w]) => low(w))), out = new Map(list.map((p) => [low(p[0]), p]));
  for (const [w] of shown) if (!stay.has(low(w))) out.delete(low(w));
  for (const p of kept) out.set(low(p[0]), p);
  return cleanEvery([...out.values()]);
}

// ---- this browser's list

let words = null;
const read = () => { try { return cleanEvery(JSON.parse(localStorage.getItem(KEY))?.words); } catch { return []; } };
export const everyWords = () => (words ||= read());
// change(list) gives the new one. It starts from what's stored, which another tab may have
// changed. Returns whether anything did, or null when it couldn't be kept.
export function changeEvery(change) {
  const was = read(), next = cleanEvery(change(was));
  if (JSON.stringify(was) === JSON.stringify(next)) return false;
  try { localStorage.setItem(KEY, JSON.stringify({ words: next })); } catch { return null; }
  words = next;
  return true;
}

// ---- the list in Settings, Text to speech

const $ = (id) => document.getElementById(id);
let hooks = { changed: () => {}, hear: () => {}, toast: () => {} };
let shown = [], rows = [];
const pairs = () => rows.map((r) => [r.w.value.trim(), r.s.value.trim()]).filter(([w, s]) => w && s);

function keep() {
  const now = cleanEvery(pairs()), did = changeEvery((list) => editEvery(list, shown, now));
  if (did === null) return hooks.toast('Couldn’t keep the word: this browser’s storage is full or blocked');
  shown = now;
  if (did) hooks.changed();
}
function addRow(word = '', as = '') {
  const w = document.createElement('input'), s = document.createElement('input');
  const arrow = document.createElement('span'), hear = document.createElement('button'), del = document.createElement('button');
  w.value = word; w.placeholder = 'As written'; w.spellcheck = false; w.maxLength = 200; w.setAttribute('aria-label', 'Word or phrase, as written');
  s.value = as; s.placeholder = 'Say it like'; s.spellcheck = false; s.maxLength = 200; s.setAttribute('aria-label', 'How to say it');
  arrow.className = 'arrow'; arrow.textContent = '→';
  hear.textContent = 'Hear'; hear.dataset.tip = 'Hear it in the project’s voice';
  del.textContent = '×'; del.setAttribute('aria-label', 'Remove this word');
  const row = { w, s, els: [w, arrow, s, hear, del] };
  for (const el of [w, s]) el.addEventListener('change', keep);
  w.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); s.focus(); } });
  s.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); keep(); } });
  hear.addEventListener('click', () => { const t = s.value.trim() || w.value.trim(); if (t) hooks.hear(t); });
  del.addEventListener('click', () => {
    row.els.forEach((el) => el.remove());
    rows = rows.filter((r) => r !== row);
    keep();
    $('everySayAdd').focus();
  });
  $('everySayRows').append(...row.els);
  rows.push(row);
  return row;
}
// Shows the list as it is now, unless it's being typed in.
export function showEvery() {
  const box = $('everySayRows');
  if (box.contains(document.activeElement)) return;
  const now = everyWords();
  if (rows.length && JSON.stringify(now) === JSON.stringify(shown)) return;
  box.textContent = '';
  rows = []; shown = now;
  for (const [w, s] of now) addRow(w, s);
}
export function initEvery(h) {
  hooks = { ...hooks, ...h };
  $('everySayAdd').addEventListener('click', () => {
    if (rows.length >= MAX_EVERY) return hooks.toast(`The list is full: it holds ${MAX_EVERY} words`);
    (rows.find((r) => !r.w.value.trim()) || addRow()).w.focus();
  });
  window.addEventListener('storage', (e) => {
    if (e.key && e.key !== KEY) return;
    words = null;
    showEvery();
    hooks.changed();
  });
}
