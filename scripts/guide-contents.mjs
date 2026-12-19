// Writes the Contents list in every guide from its headings, so the two always match.
// A guide's title and opening lines come first, then Contents, then the rest.
// Usage: node scripts/guide-contents.mjs          (writes them)
//        node scripts/guide-contents.mjs --check  (only says which are out of date)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { slug } from '../app/js/guide.js';

const root = new URL('../', import.meta.url);
export const guides = () => ['FEATURES.md', ...readdirSync(new URL('Guides/', root)).filter((f) => f.endsWith('.md')).map((f) => `Guides/${f}`)];

// The guide with its Contents list brought up to date: sections, and the parts inside them.
export function withContents(md) {
  const lines = md.split('\n'), heads = [];
  let code = false, first = -1, old = -1, after = -1;
  lines.forEach((l, i) => {
    if (/^\s*```/.test(l)) code = !code;
    const m = !code && l.match(/^(#{2,3}) (.+)$/);
    if (!m) return;
    if (old >= 0 && after < 0) after = i;
    if (m[2] === 'Contents') { old = i; return; }
    if (first < 0) first = i;
    heads.push(`${m[1].length === 3 ? '  ' : ''}- [${m[2].replace(/[[\]]/g, '')}](#${slug(m[2])})`);
  });
  if (!heads.length) return md;
  const intro = lines.slice(0, old >= 0 ? old : first).join('\n').trimEnd();
  const rest = lines.slice(old >= 0 ? after : first).join('\n');
  return `${intro}\n\n## Contents\n\n${heads.join('\n')}\n\n${rest}`;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const stale = [];
  for (const f of guides()) {
    const at = new URL(f, root), md = readFileSync(at, 'utf8'), now = withContents(md);
    if (now === md) continue;
    stale.push(f);
    if (!process.argv.includes('--check')) writeFileSync(at, now);
  }
  console.log(stale.length ? `${process.argv.includes('--check') ? 'Out of date' : 'Updated'}: ${stale.join(', ')}` : 'Every Contents list is up to date');
  if (stale.length && process.argv.includes('--check')) process.exit(1);
}
