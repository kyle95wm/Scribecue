// Splitting a block's text in two: between the words being said at the playhead, or at the
// text cursor. Tags such as <i> and notes in [square brackets] stay whole. No DOM here.
import { ENDED } from './mergetext.js';

const WHOLE = /<[^>]*>|\{[^}]*\}|\[[^\]]*\]/g; // no cut inside these
const TAGS = /<[^>]*>|\{[^}]*\}/g;
const seen = (s) => s.replace(TAGS, '').trim();
const length = (s) => seen(s).replace(/\s+/g, ' ').length;

// How close the end of a sentence has to be to the playhead's place in the words to be cut
// at instead: a share of the text, within these many letters.
const NEAR = 0.15, NEAR_MIN = 10, NEAR_MAX = 30;

// A full stop after one of these, or after an initial, doesn't end a sentence.
const SHORT = /(?:^|[\s("“‘'])(?:Mr|Mrs|Ms|Mx|Dr|Prof|Rev|Sgt|Capt|Lt|Col|Gen|St|Jr|Sr|No|vs|[A-Z])\.$/;

const endsSentence = (before, after) => {
  const a = seen(before), b = seen(after);
  return ENDED.test(a) && !SHORT.test(a) && !/^\p{Ll}/u.test(b);
};

// The gaps between words where the text can be cut: { at, to, end }, the spaces running from
// `at` to `to`, and whether a sentence or a line ends there.
function gaps(text) {
  const masked = text.replace(WHOLE, (m) => '\0'.repeat(m.length)), out = [];
  for (const m of masked.matchAll(/\s+/g)) {
    const at = m.index, to = at + m[0].length, before = text.slice(0, at), after = text.slice(to);
    if (seen(before) && seen(after)) out.push({ at, to, end: /[\r\n]/.test(m[0]) || endsSentence(before, after) });
  }
  return out;
}

const nearest = (list, far) => list.reduce((best, g) => (!best || far(g) < far(best) ? g : best), null);

// Both halves of the text. A tag open across the cut, such as <i>, closes in the first half
// and opens again in the second.
function cut(text, { at, to }) {
  const a = text.slice(0, at), b = text.slice(to), open = [];
  for (const [tag, close, name] of a.matchAll(/<(\/?)([a-z]\w*)[^>]*>/gi)) {
    if (!close) open.push({ tag, name });
    else {
      const k = open.findLastIndex((o) => o.name.toLowerCase() === name.toLowerCase());
      if (k >= 0) open.splice(k, 1);
    }
  }
  const across = open.filter((o) => b.toLowerCase().includes(`</${o.name.toLowerCase()}>`));
  return [a + across.map((o) => `</${o.name}>`).reverse().join(''), across.map((o) => o.tag).join('') + b];
}

// Splits the text as far through the words as `share` (0 to 1) is through the block, or at
// the end of a sentence close by. It takes the words to be said at an even pace. lettersIn: how
// many letters of some text are said. Text with nowhere to cut stays in the first half.
export function splitAtShare(text, share, lettersIn = length) {
  const all = gaps(text);
  if (!all.length) return [text, ''];
  const measure = lettersIn(text) ? lettersIn : length, total = measure(text), aim = share * total;
  const far = new Map(all.map((g) => [g, Math.abs(measure(text.slice(0, g.at)) + 0.5 - aim)]));
  const by = (g) => far.get(g), near = Math.min(NEAR_MAX, Math.max(NEAR_MIN, total * NEAR));
  return cut(text, nearest(all.filter((g) => g.end && by(g) <= near), by) || nearest(all, by));
}

// Splits the text at the text cursor, or the gap nearest it when it's inside a word. Null if
// that leaves no words on one side.
export function splitAtCursor(text, pos) {
  if (!seen(text.slice(0, pos)) || !seen(text.slice(pos))) return null;
  const g = nearest(gaps(text), ({ at, to }) => Math.max(at - pos, pos - to, 0));
  return g && cut(text, g);
}

// How far through the words the first of two halves goes, 0 to 1: about when it was said.
export function shareOf([a, b], lettersIn = length) {
  const x = lettersIn(a), y = lettersIn(b);
  return x + y ? x / (x + y) : 0.5;
}

// The last word of some text, to say where it was split.
export const lastWord = (text) => seen(text).split(/\s+/).at(-1);
