// Spelling and grammar checks, away from the page. The dictionary stays loaded while the
// worker lives, and proofdialog.js ends the worker when it's been idle for a while. It checks
// a whole script (blocks), says which words aren't in the dictionary (look), or suggests what
// to write instead of one (suggest).
import nspell from '../vendor/nspell.js';
import { spellingIssues, grammarIssues, mergeIssues, notInDictionary, suggestions } from './proofing.js';

let lang = '', dict = null, memo = new Map(), knew = new Set();
async function read(want) {
  const part = async (ext) => {
    const r = await fetch(new URL(`../vendor/dictionaries/${want}.${ext}`, import.meta.url));
    if (!r.ok) throw new Error(`the ${want} dictionary didn’t load`);
    return r.text();
  };
  const [aff, dic] = await Promise.all([part('aff'), part('dic')]);
  dict = nspell(aff, dic);
  lang = want;
  memo = new Map();
}

async function answer({ job, language, known, blocks, look, suggest }) {
  if (language !== lang) await read(language);
  if (look) return { wrong: notInDictionary(look, dict) };
  if (suggest) return { fixes: suggestions(suggest, dict) };
  // Known words change more often than the dictionary, and they decide what's in the memo.
  const words = new Set(known);
  if (knew.size !== words.size || [...words].some((w) => !knew.has(w))) memo = new Map();
  knew = words;
  const list = [];
  for (let i = 0; i < blocks.length; i += 100) {
    list.push(...spellingIssues(blocks.slice(i, i + 100), dict, words, memo));
    self.postMessage({ job, done: Math.min(i + 100, blocks.length), total: blocks.length });
  }
  return { issues: mergeIssues(blocks, grammarIssues(blocks), list) };
}

// One at a time, so a question never meets another one's dictionary.
let last = Promise.resolve();
self.onmessage = ({ data }) => {
  last = last.then(() => answer(data)).then(
    (result) => self.postMessage({ job: data.job, result }),
    (e) => self.postMessage({ job: data.job, error: e.message || 'The check didn’t finish' }),
  );
};
