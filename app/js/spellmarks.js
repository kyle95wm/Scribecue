// Underlines misspelled words in the list of blocks, with a menu of fixes on a right-click.
// Each word is looked up once, in proofing-worker.js, and remembered here. So after the first
// look at a script, an edit only asks about words it hasn't seen. Suggestions are slow to
// make, so they're only asked for when the menu opens.
import { knownWords, misspelled, newWords } from './proofing.js';
import { askWorker, spellingLanguage, underlining, isIgnored, ignoredWords, ignoreWord } from './proofdialog.js';

const $ = (id) => document.getElementById(id);
const AFTER = 400; // ms after the last change, so a word isn't marked while it's being typed
const SLICE = 8; // ms of work at a time, so a long script doesn't hold up the page
const SLOW = 250; // ms: past this, the menu opens while the suggestions are still coming

let h, timer = null, run = 0;
let language = '', right = new Map(); // a word, as newWords gives it -> whether the dictionary has it
let known = new Set(), rules = ''; // what counts as right, and the same as one string
const marks = new Map(); // block id -> { text, words: [{ word, start, end }], sure }

const NONE = [];
const wrong = (text) => misspelled(text, right, known).filter((w) => !isIgnored(w.word));
// The words to underline in a block. If its text has just changed, words looked up before are
// marked straight away, so the others in the block don't blink, and the rest once it's looked at.
export function wrongIn(c) {
  const m = marks.get(c.id);
  if (m?.text === c.text) return m.words;
  const words = rules ? wrong(c.text) : NONE;
  marks.set(c.id, { text: c.text, words, sure: false });
  return words;
}
export const unseen = (c) => { const m = marks.get(c.id); return m?.text !== c.text || !m.sure; };

// Looks at the blocks again soon: after an edit, or a change to what counts as right.
export function spellSoon() {
  if (!h) return;
  run++; // whatever is under way is out of date
  clearTimeout(timer);
  timer = setTimeout(look, AFTER);
}

const on = () => underlining() && h.shows();
const pause = () => new Promise((r) => setTimeout(r));

async function look() {
  const mine = ++run, blocks = h.blocks();
  // Goes through the blocks a few ms at a time. False if something changed meanwhile.
  const each = async (fn) => {
    let since = performance.now();
    for (const b of blocks) {
      fn(b);
      if (performance.now() - since < SLICE) continue;
      await pause();
      if (mine !== run) return false;
      since = performance.now();
    }
    return true;
  };
  const set = (b, words) => {
    const was = wrongIn(b);
    marks.set(b.id, { text: b.text, words, sure: true });
    if (words.length !== was.length || words.some((w, i) => w.start !== was[i].start || w.end !== was[i].end)) h.paint(b);
  };
  if (!on()) { rules = ''; await each((b) => set(b, NONE)); return; }
  if (language !== spellingLanguage()) { language = spellingLanguage(); right = new Map(); }
  known = knownWords({ words: h.words(), notes: `${h.generalNotes()}\n${h.notes()}`, blocks, say: h.everySay() });
  // Most changes are to one block, or to times alone. The rest are only looked at again when
  // what counts as right has changed.
  const now = JSON.stringify([language, ...known, '', ...ignoredWords()]), all = now !== rules;
  const due = (b) => all || unseen(b), ask = new Set();
  if (!await each((b) => { if (due(b)) for (const w of newWords(b.text, right)) ask.add(w); })) return;
  if (ask.size) {
    const words = [...ask], lang = language;
    let bad;
    // Without the dictionary there's nothing to underline. The next change tries again.
    try { bad = new Set((await askWorker({ language: lang, look: words })).wrong); } catch { return; }
    if (lang === language) for (const w of words) right.set(w, !bad.has(w));
    if (mine !== run) return;
  }
  const ids = new Set(blocks.map((b) => b.id));
  for (const id of marks.keys()) if (!ids.has(id)) marks.delete(id);
  if (await each((b) => { if (due(b)) set(b, wrong(b.text)); })) rules = now;
}

// ---- the menu

let menu, at = null; // what the menu is for: { block, text, word, start, end }

function item(label, click, tip = '') {
  const b = document.createElement('button');
  b.setAttribute('role', 'menuitem');
  b.textContent = label;
  if (tip) { b.dataset.tip = tip; b.setAttribute('aria-description', tip); }
  b.addEventListener('click', () => { h.closeMenus(); click(); });
  return b;
}
function note(text) {
  const p = document.createElement('p');
  p.className = 'dim small';
  p.textContent = text;
  return p;
}

function fill(fixes) {
  const { block, text, word, start, end } = at, rows = [];
  if (h.canEdit()) {
    if (!fixes) rows.push(note('Looking for suggestions…'));
    else if (!fixes.length) rows.push(note('No suggestions'));
    else rows.push(...fixes.map((fix) => item(fix, () => h.fix(block, text, start, end, fix))));
    rows.push(Object.assign(document.createElement('hr'), { className: 'menusep' }));
  }
  rows.push(item('Ignore', () => ignoreWord(word), 'Stop marking this word until you open another project'));
  if (h.canEdit()) rows.push(item('Add to project', () => h.addWord(word.replace(/['’]s$/, '')), 'Accept this word in this project. It’s saved with it'));
  menu.replaceChildren(...rows);
}

// At the pointer: below it, or above it where there's no room.
function place(x, y) {
  const w = menu.offsetWidth, tall = menu.offsetHeight;
  menu.style.left = `${Math.max(8, Math.min(x, innerWidth - w - 8))}px`;
  menu.style.top = `${y + tall <= innerHeight - 8 ? y : Math.max(8, y - tall)}px`;
}

async function open(e, c, w) {
  const mine = at = { block: c.id, text: c.text, ...w };
  const { clientX: x, clientY: y } = e;
  let fixes = null;
  const show = () => {
    if (at !== mine) return;
    const fresh = menu.hidden, held = menu.contains(document.activeElement) ? document.activeElement.textContent : '';
    fill(fixes);
    menu.hidden = false;
    place(x, y);
    const items = [...menu.querySelectorAll('[role="menuitem"]')];
    if (fresh || held) (items.find((b) => b.textContent === held) || items[0]).focus();
  };
  if (!h.canEdit()) return show();
  const slow = setTimeout(show, SLOW);
  try { ({ fixes } = await askWorker({ language: spellingLanguage(), suggest: w.word })); } catch { fixes = []; }
  clearTimeout(slow);
  // Closed while it was still looking: it stays closed.
  if (at === mine) show();
}

// hooks: blocks, words, notes, generalNotes, everySay, shows (the mode has underlines),
// canEdit, paint(block), fix(id, text, start, end, fix), addWord(word), closeMenus.
export function initSpellMarks(hooks) {
  h = hooks;
  menu = $('spellMenu');
  $('list').addEventListener('contextmenu', (e) => {
    const el = e.target.closest('.misspelled'), id = +el?.closest('.row').dataset.id;
    const c = el && h.blocks().find((b) => b.id === id), w = c && wrongIn(c).find((m) => m.start === +el.dataset.at);
    if (!w) return;
    e.preventDefault();
    h.closeMenus();
    open(e, c, w);
  });
  // A click elsewhere or Esc also stops a menu that hasn't opened yet.
  document.addEventListener('pointerdown', (e) => { if (!menu.contains(e.target)) at = null; }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' || menu.hidden) at = null; }, true);
  menu.addEventListener('click', () => { at = null; });
  addEventListener('resize', () => { at = null; if (!menu.hidden) h.closeMenus(); });
  // Settings has the notes and sounds-like words for every project, which count as right.
  $('settingsDlg').addEventListener('close', spellSoon);
  spellSoon();
}
